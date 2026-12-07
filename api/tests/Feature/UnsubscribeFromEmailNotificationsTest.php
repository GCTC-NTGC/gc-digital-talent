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
            }
        }
    ';

    protected string $mutation = /** @lang GraphQL */ '
        mutation UnsubscribeFromEmailNotifications($userId: UUID!, $signature: String!, $families: [NotificationFamily!]!) {
            unsubscribeFromEmailNotifications(userId: $userId, signature: $signature, families: $families) {
                email
                enabledEmailNotifications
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
        ]);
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
                ],
            ],
        ]);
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
            'families' => [NotificationFamily::JOB_ALERT->name],
        ]))->assertExactJson([
            'data' => [
                'unsubscribeFromEmailNotifications' => [
                    'email' => 'unsubscribe-test@example.org',
                    'enabledEmailNotifications' => [NotificationFamily::APPLICATION_UPDATE->name],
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
            'families' => [NotificationFamily::APPLICATION_UPDATE->name, NotificationFamily::JOB_ALERT->name],
        ]));

        $this->assertSame([], $this->user->fresh()->enabled_email_notifications);
    }

    public function testMutationLeavesInAppNotificationsUnchanged(): void
    {
        $this->graphQL($this->mutation, $this->signedArgs([
            'families' => [NotificationFamily::APPLICATION_UPDATE->name, NotificationFamily::JOB_ALERT->name],
        ]));

        $this->assertSame(
            [NotificationFamily::APPLICATION_UPDATE->name, NotificationFamily::JOB_ALERT->name],
            $this->user->fresh()->enabled_in_app_notifications
        );
    }

    public function testMutationNeverSubscribes(): void
    {
        $this->user->enabled_email_notifications = [NotificationFamily::APPLICATION_UPDATE->name];
        $this->user->save();

        $this->graphQL($this->mutation, $this->signedArgs([
            'families' => [NotificationFamily::JOB_ALERT->name, NotificationFamily::SYSTEM_MESSAGE->name],
        ]));

        $this->assertSame(
            [NotificationFamily::APPLICATION_UPDATE->name],
            $this->user->fresh()->enabled_email_notifications
        );
    }

    public function testMutationRejectsInvalidLinks(): void
    {
        foreach ($this->invalidSignatureCases() as $case => $args) {
            $this->graphQL($this->mutation, [...$args, 'families' => [NotificationFamily::JOB_ALERT->name]])
                ->assertGraphQLValidationError('signature', ErrorCode::UNSUBSCRIBE_LINK_INVALID->name);
        }

        $this->assertCount(2, $this->user->fresh()->enabled_email_notifications);
    }
}
