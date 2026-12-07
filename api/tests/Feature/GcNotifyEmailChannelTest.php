<?php

namespace Tests\Feature;

use App\Jobs\GcNotifyApiRequest;
use App\Models\User;
use App\Notifications\AdHocEmail;
use App\Notifications\CanBeSentViaGcNotifyEmail;
use App\Notifications\GcNotifyEmailChannel;
use App\Notifications\Messages\GcNotifyEmailMessage;
use App\Notifications\VerifyWorkEmail;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class GcNotifyEmailChannelTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolePermissionSeeder::class);

        config([
            'notify.client.apiKey' => 'test-key',
            'notify.templates.verify_email_en' => 'template-id-en',
            'notify.templates.verify_email_fr' => 'template-id-fr',
        ]);

        Queue::fake();
    }

    /**
     * A notification that sends to whatever addresses it is given
     *
     * @param  array<int, string>  $emailAddresses
     */
    private function makeNotification(array $emailAddresses): CanBeSentViaGcNotifyEmail
    {
        return new class($emailAddresses) extends Notification implements CanBeSentViaGcNotifyEmail
        {
            public function __construct(private array $emailAddresses) {}

            public function toGcNotifyEmail(User $notifiable): GcNotifyEmailMessage
            {
                return new GcNotifyEmailMessage('template-id', ['body' => 'test']);
            }

            public function toGcNotifyEmailAddresses(User $notifiable): array
            {
                return $this->emailAddresses;
            }
        };
    }

    public function testLowPriorityNotificationIsQueuedOnTheLowQueue(): void
    {
        $user = User::factory()->create();

        $user->notify(new AdHocEmail('template-id-en', 'template-id-fr'));

        Queue::assertPushedOn('default-low', GcNotifyApiRequest::class);
    }

    public function testOtherNotificationIsQueuedOnTheMainQueue(): void
    {
        $user = User::factory()->create([
            'work_email' => 'example@gc.ca',
        ]);

        $user->notify(new VerifyWorkEmail($user->work_email));

        Queue::assertPushedOn('default', GcNotifyApiRequest::class);
    }

    public function testSendsOneRequestPerAddress(): void
    {
        $user = User::factory()->create();

        (new GcNotifyEmailChannel())->send($user, $this->makeNotification(['contact@example.com', 'work@gc.ca']));

        Queue::assertPushed(GcNotifyApiRequest::class, 2);
        Queue::assertPushed(GcNotifyApiRequest::class, fn (GcNotifyApiRequest $job) => $job->emailAddress === 'contact@example.com');
        Queue::assertPushed(GcNotifyApiRequest::class, fn (GcNotifyApiRequest $job) => $job->emailAddress === 'work@gc.ca');
    }

    public function testDoesNotSendTheSameAddressTwice(): void
    {
        $user = User::factory()->create();

        (new GcNotifyEmailChannel())->send($user, $this->makeNotification(['Same@gc.ca', 'same@GC.ca']));

        Queue::assertPushed(GcNotifyApiRequest::class, 1);
        Queue::assertPushed(GcNotifyApiRequest::class, fn (GcNotifyApiRequest $job) => $job->emailAddress === 'Same@gc.ca');
    }

    public function testDoesNotSendWithoutAnAddress(): void
    {
        $user = User::factory()->create();

        (new GcNotifyEmailChannel())->send($user, $this->makeNotification([]));
        (new GcNotifyEmailChannel())->send($user, $this->makeNotification(['', ' ']));

        Queue::assertNothingPushed();
    }
}
