<?php

namespace Tests\Feature\Notifications;

use App\Enums\ErrorCode;
use App\Enums\NotificationFamily;
use App\Models\User;
use App\Support\Signature;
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

    protected string $mutation = /** @lang GraphQL */ '
        mutation UnsubscribeFromEmailNotifications(
            $email: Email!
            $signature: String!
            $families: [NotificationFamily!]!
        ) {
            unsubscribeFromEmailNotifications(
                email: $email
                signature: $signature
                families: $families
            )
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

    private function signedArgs(string $email, array $extra = []): array
    {
        return [
            'email' => $email,
            'signature' => Signature::signUnsubscribeEmail($email),
            ...$extra,
        ];
    }

    private function invalidSignatureCases(): array
    {
        $signature = Signature::signUnsubscribeEmail($this->user->email);

        return [
            'tampered signature' => [
                'email' => $this->user->email,
                'signature' => substr($signature, 0, -1).($signature[-1] === 'a' ? 'b' : 'a'),
            ],
            'signature for another email' => [
                'email' => $this->user->email,
                'signature' => Signature::signUnsubscribeEmail('someone-else@example.org'),
            ],
            'signature for the same user\'s work email' => [
                'email' => $this->user->email,
                'signature' => Signature::signUnsubscribeEmail($this->user->work_email),
            ],
            'email no user has' => [
                'email' => 'nobody@example.org',
                'signature' => Signature::signUnsubscribeEmail('nobody@example.org'),
            ],
        ];
    }

    public function testContactEmailLinkUnsubscribesOnlyContactEmail(): void
    {
        $this->graphQL($this->mutation, $this->signedArgs($this->user->email, [
            'families' => [NotificationFamily::JOB_ALERT->name],
        ]))->assertExactJson(['data' => ['unsubscribeFromEmailNotifications' => true]]);

        $user = $this->user->fresh();
        $this->assertSame([NotificationFamily::APPLICATION_UPDATE->name], $user->enabled_email_notifications);
        $this->assertSame(
            [NotificationFamily::SYSTEM_MESSAGE->name, NotificationFamily::JOB_ALERT->name],
            $user->enabled_work_email_notifications
        );
    }

    public function testWorkEmailLinkUnsubscribesOnlyWorkEmail(): void
    {
        $this->graphQL($this->mutation, $this->signedArgs($this->user->work_email, [
            'families' => [NotificationFamily::JOB_ALERT->name],
        ]))->assertExactJson(['data' => ['unsubscribeFromEmailNotifications' => true]]);

        $user = $this->user->fresh();
        $this->assertSame([NotificationFamily::SYSTEM_MESSAGE->name], $user->enabled_work_email_notifications);
        $this->assertSame(
            [NotificationFamily::APPLICATION_UPDATE->name, NotificationFamily::JOB_ALERT->name],
            $user->enabled_email_notifications
        );
    }

    public function testEmailMatchesIgnoringCase(): void
    {
        $this->graphQL($this->mutation, $this->signedArgs('Unsubscribe-Test@Example.ORG', [
            'families' => [NotificationFamily::JOB_ALERT->name],
        ]))->assertExactJson(['data' => ['unsubscribeFromEmailNotifications' => true]]);

        $this->assertSame([NotificationFamily::APPLICATION_UPDATE->name], $this->user->fresh()->enabled_email_notifications);
    }

    public function testSharedContactAndWorkEmailUnsubscribesBoth(): void
    {
        // Different case on each column, so each one must match ignoring case.
        $this->user->forceFill(['work_email' => 'Unsubscribe-Test@Example.org'])->save();

        $this->graphQL($this->mutation, $this->signedArgs($this->user->email, [
            'families' => [NotificationFamily::JOB_ALERT->name],
        ]))->assertExactJson(['data' => ['unsubscribeFromEmailNotifications' => true]]);

        $user = $this->user->fresh();
        $this->assertSame([NotificationFamily::APPLICATION_UPDATE->name], $user->enabled_email_notifications);
        $this->assertSame([NotificationFamily::SYSTEM_MESSAGE->name], $user->enabled_work_email_notifications);
    }

    public function testMutationUnsubscribesFromAllChosenFamilies(): void
    {
        $this->graphQL($this->mutation, $this->signedArgs($this->user->work_email, [
            'families' => [
                NotificationFamily::SYSTEM_MESSAGE->name,
                NotificationFamily::APPLICATION_UPDATE->name,
                NotificationFamily::JOB_ALERT->name,
            ],
        ]));

        $this->assertSame([], $this->user->fresh()->enabled_work_email_notifications);
    }

    public function testMutationLeavesInAppNotificationsUnchanged(): void
    {
        $this->graphQL($this->mutation, $this->signedArgs($this->user->email, [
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
        $this->user->enabled_work_email_notifications = [NotificationFamily::APPLICATION_UPDATE->name];
        $this->user->save();

        foreach ([$this->user->email, $this->user->work_email] as $email) {
            $this->graphQL($this->mutation, $this->signedArgs($email, [
                'families' => [NotificationFamily::JOB_ALERT->name, NotificationFamily::SYSTEM_MESSAGE->name],
            ]));
        }

        $user = $this->user->fresh();
        $this->assertSame([NotificationFamily::APPLICATION_UPDATE->name], $user->enabled_email_notifications);
        $this->assertSame([NotificationFamily::APPLICATION_UPDATE->name], $user->enabled_work_email_notifications);
    }

    public function testMutationRejectsInvalidLinks(): void
    {
        foreach ($this->invalidSignatureCases() as $case => $args) {
            $this->graphQL($this->mutation, [
                ...$args,
                'families' => [NotificationFamily::JOB_ALERT->name],
            ])
                ->assertGraphQLValidationError('signature', ErrorCode::UNSUBSCRIBE_LINK_INVALID->name);
        }

        $user = $this->user->fresh();
        $this->assertCount(2, $user->enabled_email_notifications);
        $this->assertCount(2, $user->enabled_work_email_notifications);
    }

    public function testMutationRejectsDeletedUser(): void
    {
        $args = $this->signedArgs($this->user->email, ['families' => [NotificationFamily::JOB_ALERT->name]]);
        $this->user->delete();

        $this->graphQL($this->mutation, $args)
            ->assertGraphQLValidationError('signature', ErrorCode::UNSUBSCRIBE_LINK_INVALID->name);
    }
}
