<?php

namespace Tests\Feature;

use App\Enums\ErrorCode;
use App\Enums\NotificationFamily;
use App\Models\User;
use App\Support\UnsubscribeSignature;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Nuwave\Lighthouse\Testing\MakesGraphQLRequests;
use Nuwave\Lighthouse\Testing\RefreshesSchemaCache;
use Tests\TestCase;
use Tests\UsesUnprotectedGraphqlEndpoint;

class UnsubscribeFromEmailNotificationsTest extends TestCase
{
    use MakesGraphQLRequests;
    use RefreshDatabase;
    use RefreshesSchemaCache;
    use UsesUnprotectedGraphqlEndpoint;

    protected string $query = /** @lang GraphQL */ '
        query EmailNotificationSubscriptions($userId: UUID!, $signature: String!) {
            emailNotificationSubscriptions(userId: $userId, signature: $signature) {
                email
                enabledEmailNotifications
                workEmail
                enabledWorkEmailNotifications
            }
        }
    ';

    protected string $mutation = /** @lang GraphQL */ '
        mutation UnsubscribeFromEmailNotifications(
            $userId: UUID!
            $signature: String!
            $emailFamilies: [NotificationFamily!]
            $workEmailFamilies: [NotificationFamily!]
        ) {
            unsubscribeFromEmailNotifications(
                userId: $userId
                signature: $signature
                emailFamilies: $emailFamilies
                workEmailFamilies: $workEmailFamilies
            ) {
                email
                enabledEmailNotifications
                workEmail
                enabledWorkEmailNotifications
            }
        }
    ';

    protected User $user;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);

        $this->user = User::factory()->create([
            'email' => 'unsubscribe-test@example.org',
            'enabled_email_notifications' => [
                NotificationFamily::APPLICATION_UPDATE->name,
                NotificationFamily::JOB_ALERT->name,
            ],
            'enabled_in_app_notifications' => [
                NotificationFamily::APPLICATION_UPDATE->name,
                NotificationFamily::JOB_ALERT->name,
            ],
            'enabled_work_email_notifications' => [
                NotificationFamily::SYSTEM_MESSAGE->name,
                NotificationFamily::JOB_ALERT->name,
            ],
        ]);
        // Set after creation so the work email setter can't clear the verification.
        $this->user->forceFill([
            'work_email' => 'unsubscribe-test@gc.ca',
            'work_email_verified_at' => now(),
        ])->save();
    }

    private function signedArgs(array $extra = []): array
    {
        return [
            'userId' => $this->user->id,
            'signature' => UnsubscribeSignature::sign($this->user->id),
            ...$extra,
        ];
    }

    private function invalidSignatureCases(): array
    {
        $signature = UnsubscribeSignature::sign($this->user->id);
        $missingUserId = '9f1c2b3a-0000-4000-8000-000000000099';

        return [
            'tampered signature' => [
                'userId' => $this->user->id,
                'signature' => substr($signature, 0, -1).($signature[-1] === 'a' ? 'b' : 'a'),
            ],
            'signature for another user' => [
                'userId' => $this->user->id,
                'signature' => UnsubscribeSignature::sign(User::factory()->create()->id),
            ],
            'missing user' => [
                'userId' => $missingUserId,
                'signature' => UnsubscribeSignature::sign($missingUserId),
            ],
        ];
    }

    public function testQueryShowsEmailAndEnabledFamiliesWithoutSigningIn(): void
    {
        $this->graphQL($this->query, $this->signedArgs())->assertExactJson([
            'data' => [
                'emailNotificationSubscriptions' => [
                    'email' => 'unsubscribe-test@example.org',
                    'enabledEmailNotifications' => [
                        NotificationFamily::APPLICATION_UPDATE->name,
                        NotificationFamily::JOB_ALERT->name,
                    ],
                    'workEmail' => 'unsubscribe-test@gc.ca',
                    'enabledWorkEmailNotifications' => [
                        NotificationFamily::SYSTEM_MESSAGE->name,
                        NotificationFamily::JOB_ALERT->name,
                    ],
                ],
            ],
        ]);
    }

    public function testQueryHidesUnverifiedWorkEmail(): void
    {
        $this->user->forceFill(['work_email_verified_at' => null])->save();

        $this->graphQL($this->query, $this->signedArgs())
            ->assertJsonPath('data.emailNotificationSubscriptions.workEmail', null)
            ->assertJsonPath('data.emailNotificationSubscriptions.enabledWorkEmailNotifications', []);
    }

    public function testQueryRejectsInvalidLinks(): void
    {
        foreach ($this->invalidSignatureCases() as $case => $args) {
            $this->graphQL($this->query, $args)
                ->assertGraphQLValidationError('signature', ErrorCode::UNSUBSCRIBE_LINK_INVALID->name);
        }
    }

    public function testQueryRejectsDeletedUser(): void
    {
        $args = $this->signedArgs();
        $this->user->delete();

        $this->graphQL($this->query, $args)
            ->assertGraphQLValidationError('signature', ErrorCode::UNSUBSCRIBE_LINK_INVALID->name);
    }

    public function testMutationUnsubscribesFromChosenFamiliesOnly(): void
    {
        $this->graphQL($this->mutation, $this->signedArgs([
            'emailFamilies' => [NotificationFamily::JOB_ALERT->name],
        ]))->assertExactJson([
            'data' => [
                'unsubscribeFromEmailNotifications' => [
                    'email' => 'unsubscribe-test@example.org',
                    'enabledEmailNotifications' => [NotificationFamily::APPLICATION_UPDATE->name],
                    'workEmail' => 'unsubscribe-test@gc.ca',
                    'enabledWorkEmailNotifications' => [
                        NotificationFamily::SYSTEM_MESSAGE->name,
                        NotificationFamily::JOB_ALERT->name,
                    ],
                ],
            ],
        ]);

        $this->assertSame(
            [NotificationFamily::APPLICATION_UPDATE->name],
            $this->user->fresh()->enabled_email_notifications
        );
    }

    public function testMutationUnsubscribesFromAllChosenFamilies(): void
    {
        $this->graphQL($this->mutation, $this->signedArgs([
            'emailFamilies' => [NotificationFamily::APPLICATION_UPDATE->name, NotificationFamily::JOB_ALERT->name],
        ]));

        $this->assertSame([], $this->user->fresh()->enabled_email_notifications);
    }

    public function testMutationUnsubscribesWorkEmailWithoutChangingContactEmail(): void
    {
        $this->graphQL($this->mutation, $this->signedArgs([
            'workEmailFamilies' => [NotificationFamily::SYSTEM_MESSAGE->name],
        ]))->assertJsonPath(
            'data.unsubscribeFromEmailNotifications.enabledWorkEmailNotifications',
            [NotificationFamily::JOB_ALERT->name]
        );

        $user = $this->user->fresh();
        $this->assertSame([NotificationFamily::JOB_ALERT->name], $user->enabled_work_email_notifications);
        $this->assertCount(2, $user->enabled_email_notifications);
    }

    public function testMutationUnsubscribesBothEmailsAtOnce(): void
    {
        $this->graphQL($this->mutation, $this->signedArgs([
            'emailFamilies' => [NotificationFamily::JOB_ALERT->name],
            'workEmailFamilies' => [NotificationFamily::JOB_ALERT->name],
        ]));

        $user = $this->user->fresh();
        $this->assertSame([NotificationFamily::APPLICATION_UPDATE->name], $user->enabled_email_notifications);
        $this->assertSame([NotificationFamily::SYSTEM_MESSAGE->name], $user->enabled_work_email_notifications);
    }

    public function testMutationLeavesInAppNotificationsUnchanged(): void
    {
        $this->graphQL($this->mutation, $this->signedArgs([
            'emailFamilies' => [NotificationFamily::APPLICATION_UPDATE->name, NotificationFamily::JOB_ALERT->name],
        ]));

        $this->assertSame(
            [NotificationFamily::APPLICATION_UPDATE->name, NotificationFamily::JOB_ALERT->name],
            $this->user->fresh()->enabled_in_app_notifications
        );
    }

    public function testMutationNeverSubscribes(): void
    {
        $this->user->enabled_email_notifications = [NotificationFamily::APPLICATION_UPDATE->name];
        $this->user->enabled_work_email_notifications = [NotificationFamily::JOB_ALERT->name];
        $this->user->save();

        $this->graphQL($this->mutation, $this->signedArgs([
            'emailFamilies' => [NotificationFamily::JOB_ALERT->name, NotificationFamily::SYSTEM_MESSAGE->name],
            'workEmailFamilies' => [NotificationFamily::APPLICATION_UPDATE->name, NotificationFamily::SYSTEM_MESSAGE->name],
        ]));

        $user = $this->user->fresh();
        $this->assertSame([NotificationFamily::APPLICATION_UPDATE->name], $user->enabled_email_notifications);
        $this->assertSame([NotificationFamily::JOB_ALERT->name], $user->enabled_work_email_notifications);
    }

    public function testMutationRejectsInvalidLinks(): void
    {
        foreach ($this->invalidSignatureCases() as $case => $args) {
            $this->graphQL($this->mutation, [
                ...$args,
                'emailFamilies' => [NotificationFamily::JOB_ALERT->name],
                'workEmailFamilies' => [NotificationFamily::JOB_ALERT->name],
            ])
                ->assertGraphQLValidationError('signature', ErrorCode::UNSUBSCRIBE_LINK_INVALID->name);
        }

        $user = $this->user->fresh();
        $this->assertCount(2, $user->enabled_email_notifications);
        $this->assertCount(2, $user->enabled_work_email_notifications);
    }
}
