<?php

namespace Tests\Feature;

use App\Events\UserNotificationReceived;
use App\Models\User;
use App\Notifications\Test;
use App\Notifications\UserFileGenerated;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Broadcasting\BroadcastManager;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Tests\TestCase;

class UserNotificationBroadcastTest extends TestCase
{
    use RefreshDatabase;

    protected User $user;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);
        $this->user = User::factory()->create();
    }

    public function testSubscriptionNotificationBroadcastsToUsersPrivateChannel(): void
    {
        Event::fake([UserNotificationReceived::class]);

        $this->user->notify(new UserFileGenerated('file.xlsx'));

        Event::assertDispatched(UserNotificationReceived::class, function (UserNotificationReceived $event) {
            $channel = $event->broadcastOn();

            return $channel instanceof PrivateChannel
                && $channel->name === 'private-App.Models.User.'.$this->user->id
                && $event->broadcastAs() === 'notification.received'
                && $event->broadcastWith()['type'] === 'UserFileGenerated'
                && $event->broadcastWith()['id'] === $this->user->notifications()->first()->id;
        });
    }

    public function testOtherNotificationsDoNotBroadcast(): void
    {
        Event::fake([UserNotificationReceived::class]);

        $this->user->notify(new Test('test', 'database'));

        Event::assertNotDispatched(UserNotificationReceived::class);
    }

    /**
     * Use a real Pusher-protocol broadcaster so channel auth callbacks run
     */
    private function useReverbBroadcaster(): void
    {
        config([
            'broadcasting.default' => 'reverb',
            'broadcasting.connections.reverb.key' => 'test-key',
            'broadcasting.connections.reverb.secret' => 'test-secret',
            'broadcasting.connections.reverb.app_id' => 'test-app',
        ]);
        app(BroadcastManager::class)->purge();
        require base_path('routes/channels.php');
    }

    private function authorizeChannel(string $channelName)
    {
        // actingAs() makes its guard the default, but the app's auth middleware doesn't, so put the default back
        $this->app['auth']->shouldUse('web');

        return $this->postJson('/broadcasting/auth', [
            'socket_id' => '1234.5678',
            'channel_name' => $channelName,
        ]);
    }

    public function testUserCanJoinOwnChannel(): void
    {
        $this->useReverbBroadcaster();

        $this->actingAs($this->user, 'api')
            ->authorizeChannel('private-App.Models.User.'.$this->user->id)
            ->assertOk()
            ->assertJsonStructure(['auth']);
    }

    public function testUserCannotJoinAnotherUsersChannel(): void
    {
        $this->useReverbBroadcaster();
        $otherUser = User::factory()->create();

        $this->actingAs($this->user, 'api')
            ->authorizeChannel('private-App.Models.User.'.$otherUser->id)
            ->assertForbidden();
    }

    public function testUuidsSharingLeadingDigitsDoNotMatch(): void
    {
        $this->useReverbBroadcaster();
        $user = User::factory()->create(['id' => '12345678-0000-4000-8000-000000000001']);

        $this->actingAs($user, 'api')
            ->authorizeChannel('private-App.Models.User.12345678-0000-4000-8000-000000000002')
            ->assertForbidden();
    }

    public function testChannelAuthIsRateLimitedPerUser(): void
    {
        $this->useReverbBroadcaster();
        config(['app.rate_limit' => 1]);
        $channel = 'private-App.Models.User.'.$this->user->id;

        $this->actingAs($this->user, 'api')->authorizeChannel($channel)->assertOk();
        $this->actingAs($this->user, 'api')->authorizeChannel($channel)->assertTooManyRequests();

        // another user has their own limit
        $otherUser = User::factory()->create();
        $this->actingAs($otherUser, 'api')
            ->authorizeChannel('private-App.Models.User.'.$otherUser->id)
            ->assertOk();
    }

    public function testGuestCannotAuthorizeChannels(): void
    {
        $this->useReverbBroadcaster();

        $this->authorizeChannel('private-App.Models.User.'.$this->user->id)
            ->assertUnauthorized();
    }
}
