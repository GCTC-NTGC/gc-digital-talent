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

class UnsubscribeUserFromEmailNotificationsTest extends TestCase
{
    use MakesGraphQLRequests;
    use RefreshDatabase;
    use RefreshesSchemaCache;
    use UsesUnprotectedGraphqlEndpoint;

    protected string $mutation = /** @lang GraphQL */ '
        mutation UnsubscribeUserFromEmailNotifications(
            $userId: UUID!
            $signature: String!
            $contactEmailFamilies: [NotificationFamily!]
            $workEmailFamilies: [NotificationFamily!]
        ) {
            unsubscribeUserFromEmailNotifications(
                userId: $userId
                signature: $signature
                contactEmailFamilies: $contactEmailFamilies
                workEmailFamilies: $workEmailFamilies
            )
        }
    ';

    protected User $user;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);

        $this->user = User::factory()->create([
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
    }

    private function signedArgs(array $extra = []): array
    {
        return [
            'userId' => $this->user->id,
            'signature' => Signature::signUnsubscribeUser($this->user->id),
            ...$extra,
        ];
    }

    public function testContactEmailFamiliesUnsubscribeOnlyContactEmail(): void
    {
        $this->graphQL($this->mutation, $this->signedArgs([
            'contactEmailFamilies' => [NotificationFamily::JOB_ALERT->name],
        ]))->assertExactJson(['data' => ['unsubscribeUserFromEmailNotifications' => true]]);

        $user = $this->user->fresh();
        $this->assertSame([NotificationFamily::APPLICATION_UPDATE->name], $user->enabled_email_notifications);
        $this->assertSame(
            [NotificationFamily::SYSTEM_MESSAGE->name, NotificationFamily::JOB_ALERT->name],
            $user->enabled_work_email_notifications
        );
    }

    public function testWorkEmailFamiliesUnsubscribeOnlyWorkEmail(): void
    {
        $this->graphQL($this->mutation, $this->signedArgs([
            'workEmailFamilies' => [NotificationFamily::JOB_ALERT->name],
        ]))->assertExactJson(['data' => ['unsubscribeUserFromEmailNotifications' => true]]);

        $user = $this->user->fresh();
        $this->assertSame([NotificationFamily::SYSTEM_MESSAGE->name], $user->enabled_work_email_notifications);
        $this->assertSame(
            [NotificationFamily::APPLICATION_UPDATE->name, NotificationFamily::JOB_ALERT->name],
            $user->enabled_email_notifications
        );
    }

    public function testBothFamilyListsApplyIndependently(): void
    {
        $this->graphQL($this->mutation, $this->signedArgs([
            'contactEmailFamilies' => [NotificationFamily::APPLICATION_UPDATE->name],
            'workEmailFamilies' => [NotificationFamily::SYSTEM_MESSAGE->name, NotificationFamily::JOB_ALERT->name],
        ]))->assertExactJson(['data' => ['unsubscribeUserFromEmailNotifications' => true]]);

        $user = $this->user->fresh();
        $this->assertSame([NotificationFamily::JOB_ALERT->name], $user->enabled_email_notifications);
        $this->assertSame([], $user->enabled_work_email_notifications);
    }

    public function testNoFamiliesChangesNothing(): void
    {
        $this->graphQL($this->mutation, $this->signedArgs())
            ->assertExactJson(['data' => ['unsubscribeUserFromEmailNotifications' => true]]);

        $user = $this->user->fresh();
        $this->assertCount(2, $user->enabled_email_notifications);
        $this->assertCount(2, $user->enabled_work_email_notifications);
    }

    public function testUserIdMatchesIgnoringCase(): void
    {
        $this->graphQL($this->mutation, $this->signedArgs([
            'userId' => strtoupper($this->user->id),
            'contactEmailFamilies' => [NotificationFamily::JOB_ALERT->name],
        ]))->assertExactJson(['data' => ['unsubscribeUserFromEmailNotifications' => true]]);

        $this->assertSame([NotificationFamily::APPLICATION_UPDATE->name], $this->user->fresh()->enabled_email_notifications);
    }

    public function testMutationLeavesInAppNotificationsUnchanged(): void
    {
        $this->graphQL($this->mutation, $this->signedArgs([
            'contactEmailFamilies' => [NotificationFamily::APPLICATION_UPDATE->name, NotificationFamily::JOB_ALERT->name],
            'workEmailFamilies' => [NotificationFamily::APPLICATION_UPDATE->name, NotificationFamily::JOB_ALERT->name],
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

        $this->graphQL($this->mutation, $this->signedArgs([
            'contactEmailFamilies' => [NotificationFamily::JOB_ALERT->name, NotificationFamily::SYSTEM_MESSAGE->name],
            'workEmailFamilies' => [NotificationFamily::JOB_ALERT->name, NotificationFamily::SYSTEM_MESSAGE->name],
        ]));

        $user = $this->user->fresh();
        $this->assertSame([NotificationFamily::APPLICATION_UPDATE->name], $user->enabled_email_notifications);
        $this->assertSame([NotificationFamily::APPLICATION_UPDATE->name], $user->enabled_work_email_notifications);
    }

    public function testMutationRejectsInvalidLinks(): void
    {
        $signature = Signature::signUnsubscribeUser($this->user->id);
        $otherUser = User::factory()->create();
        $unknownId = '00000000-0000-4000-8000-000000000000';

        $cases = [
            'tampered signature' => [
                'userId' => $this->user->id,
                'signature' => substr($signature, 0, -1).($signature[-1] === 'a' ? 'b' : 'a'),
            ],
            'signature for another user' => [
                'userId' => $this->user->id,
                'signature' => Signature::signUnsubscribeUser($otherUser->id),
            ],
            'signature without the purpose' => [
                'userId' => $this->user->id,
                'signature' => hash_hmac('sha256', $this->user->id, config('app.key')),
            ],
            'id no user has' => [
                'userId' => $unknownId,
                'signature' => Signature::signUnsubscribeUser($unknownId),
            ],
        ];

        foreach ($cases as $args) {
            $this->graphQL($this->mutation, [
                ...$args,
                'contactEmailFamilies' => [NotificationFamily::JOB_ALERT->name],
                'workEmailFamilies' => [NotificationFamily::JOB_ALERT->name],
            ])
                ->assertGraphQLValidationError('signature', ErrorCode::UNSUBSCRIBE_LINK_INVALID->name);
        }

        $user = $this->user->fresh();
        $this->assertCount(2, $user->enabled_email_notifications);
        $this->assertCount(2, $user->enabled_work_email_notifications);
    }

    public function testMutationRejectsDeletedUser(): void
    {
        $args = $this->signedArgs(['contactEmailFamilies' => [NotificationFamily::JOB_ALERT->name]]);
        $this->user->delete();

        $this->graphQL($this->mutation, $args)
            ->assertGraphQLValidationError('signature', ErrorCode::UNSUBSCRIBE_LINK_INVALID->name);
    }
}
