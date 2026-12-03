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

class UnsubscribeFromAllEmailNotificationsTest extends TestCase
{
    use MakesGraphQLRequests;
    use RefreshDatabase;
    use RefreshesSchemaCache;
    use UsesUnprotectedGraphqlEndpoint;

    protected string $mutation = /** @lang GraphQL */ '
        mutation UnsubscribeFromAllEmailNotifications($userId: UUID!, $signature: String!) {
            unsubscribeFromAllEmailNotifications(userId: $userId, signature: $signature)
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
        ]);
    }

    public function testValidLinkUnsubscribesWithoutSigningIn(): void
    {
        $this->graphQL($this->mutation, [
            'userId' => $this->user->id,
            'signature' => UnsubscribeSignature::sign($this->user->id),
        ])->assertExactJson([
            'data' => ['unsubscribeFromAllEmailNotifications' => true],
        ]);

        $this->assertSame([], $this->user->fresh()->enabled_email_notifications);
    }

    public function testInAppNotificationsAreUnchanged(): void
    {
        $this->graphQL($this->mutation, [
            'userId' => $this->user->id,
            'signature' => UnsubscribeSignature::sign($this->user->id),
        ]);

        $this->assertSame(
            [NotificationFamily::APPLICATION_UPDATE->name, NotificationFamily::JOB_ALERT->name],
            $this->user->fresh()->enabled_in_app_notifications
        );
    }

    public function testAlreadyUnsubscribedSucceeds(): void
    {
        $this->user->enabled_email_notifications = [];
        $this->user->save();

        $this->graphQL($this->mutation, [
            'userId' => $this->user->id,
            'signature' => UnsubscribeSignature::sign($this->user->id),
        ])->assertExactJson([
            'data' => ['unsubscribeFromAllEmailNotifications' => true],
        ]);

        $this->assertSame([], $this->user->fresh()->enabled_email_notifications);
    }

    public function testTamperedSignatureIsRejected(): void
    {
        $signature = UnsubscribeSignature::sign($this->user->id);
        $tampered = substr($signature, 0, -1).($signature[-1] === 'a' ? 'b' : 'a');

        $this->graphQL($this->mutation, [
            'userId' => $this->user->id,
            'signature' => $tampered,
        ])->assertGraphQLValidationError('signature', ErrorCode::UNSUBSCRIBE_LINK_INVALID->name);

        $this->assertCount(2, $this->user->fresh()->enabled_email_notifications);
    }

    public function testSignatureForAnotherUserIsRejected(): void
    {
        $otherUser = User::factory()->create();

        $this->graphQL($this->mutation, [
            'userId' => $this->user->id,
            'signature' => UnsubscribeSignature::sign($otherUser->id),
        ])->assertGraphQLValidationError('signature', ErrorCode::UNSUBSCRIBE_LINK_INVALID->name);

        $this->assertCount(2, $this->user->fresh()->enabled_email_notifications);
    }

    public function testMissingUserIsRejected(): void
    {
        $missingUserId = '9f1c2b3a-0000-4000-8000-000000000099';

        $this->graphQL($this->mutation, [
            'userId' => $missingUserId,
            'signature' => UnsubscribeSignature::sign($missingUserId),
        ])->assertGraphQLValidationError('signature', ErrorCode::UNSUBSCRIBE_LINK_INVALID->name);
    }

    public function testDeletedUserIsRejected(): void
    {
        $this->user->delete();

        $this->graphQL($this->mutation, [
            'userId' => $this->user->id,
            'signature' => UnsubscribeSignature::sign($this->user->id),
        ])->assertGraphQLValidationError('signature', ErrorCode::UNSUBSCRIBE_LINK_INVALID->name);
    }
}
