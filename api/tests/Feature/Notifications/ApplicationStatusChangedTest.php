<?php

namespace Tests\Feature\Notifications;

use App\Enums\NotificationFamily;
use App\Models\Notification;
use App\Models\User;
use App\Notifications\ApplicationStatusChanged;
use App\Notifications\GcNotifyEmailChannel;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Nuwave\Lighthouse\Testing\RefreshesSchemaCache;
use Tests\TestCase;

use function PHPUnit\Framework\assertEquals;
use function PHPUnit\Framework\assertEqualsCanonicalizing;
use function PHPUnit\Framework\assertFalse;

class ApplicationStatusChangedTest extends TestCase
{
    use RefreshDatabase;
    use RefreshesSchemaCache;

    private ApplicationStatusChanged $fixtureNotification;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);

        $this->fixtureNotification = new ApplicationStatusChanged(
            'poolNameEn',
            'poolNameFr',
        );
    }

    private function createUserWithWorkEmail(array $attributes): User
    {
        return User::factory()->create([
            'email' => 'contact@example.com',
            'work_email' => 'work@gc.ca',
            'work_email_verified_at' => Carbon::now(),
            'enabled_email_notifications' => [],
            'enabled_in_app_notifications' => [],
            'enabled_work_email_notifications' => [],
            ...$attributes,
        ]);
    }

    public function testWorkEmailOnly(): void
    {
        $user = $this->createUserWithWorkEmail([
            'enabled_work_email_notifications' => [NotificationFamily::APPLICATION_UPDATE->name],
        ]);
        assertEquals([GcNotifyEmailChannel::class], $this->fixtureNotification->via($user));
        assertEquals(['work@gc.ca'], $this->fixtureNotification->toGcNotifyEmailAddresses($user));
    }

    public function testWorkEmailWithContactEmailAndInApp(): void
    {
        $user = $this->createUserWithWorkEmail([
            'enabled_email_notifications' => [NotificationFamily::APPLICATION_UPDATE->name],
            'enabled_in_app_notifications' => [NotificationFamily::APPLICATION_UPDATE->name],
            'enabled_work_email_notifications' => [NotificationFamily::APPLICATION_UPDATE->name],
        ]);
        assertEqualsCanonicalizing(
            [GcNotifyEmailChannel::class, 'database'],
            $this->fixtureNotification->via($user)
        );
        assertEquals(
            ['contact@example.com', 'work@gc.ca'],
            $this->fixtureNotification->toGcNotifyEmailAddresses($user)
        );
    }

    public function testWorkEmailOtherFamilyOnly(): void
    {
        $user = $this->createUserWithWorkEmail([
            'enabled_work_email_notifications' => [NotificationFamily::JOB_ALERT->name],
        ]);
        assertEquals([], $this->fixtureNotification->via($user));
    }

    public function testWorkEmailUnverified(): void
    {
        $user = $this->createUserWithWorkEmail([
            'work_email_verified_at' => null,
            'enabled_work_email_notifications' => [NotificationFamily::APPLICATION_UPDATE->name],
        ]);
        assertEquals([], $this->fixtureNotification->via($user));
    }

    public function testWorkEmailMissing(): void
    {
        $user = $this->createUserWithWorkEmail([
            'work_email' => null,
            'work_email_verified_at' => null,
            'enabled_work_email_notifications' => [NotificationFamily::APPLICATION_UPDATE->name],
        ]);
        assertEquals([], $this->fixtureNotification->via($user));
    }

    public function testWorkEmailSameAsContactEmailIsSkipped(): void
    {
        $user = $this->createUserWithWorkEmail([
            'email' => 'Same@gc.ca',
            'work_email' => 'same@GC.ca',
            'enabled_email_notifications' => [NotificationFamily::APPLICATION_UPDATE->name],
            'enabled_work_email_notifications' => [NotificationFamily::APPLICATION_UPDATE->name],
        ]);
        assertEquals([GcNotifyEmailChannel::class], $this->fixtureNotification->via($user));
    }

    public function testWorkEmailSameAsContactEmailSentWhenContactDisabled(): void
    {
        $user = $this->createUserWithWorkEmail([
            'email' => 'same@gc.ca',
            'work_email' => 'same@gc.ca',
            'enabled_work_email_notifications' => [NotificationFamily::APPLICATION_UPDATE->name],
        ]);
        assertEquals([GcNotifyEmailChannel::class], $this->fixtureNotification->via($user));
        assertEquals(['same@gc.ca'], $this->fixtureNotification->toGcNotifyEmailAddresses($user));
    }

    // respects each user's notification preferences
    public function testRespectsNotificationPreferencesNone(): void
    {
        $user = User::factory()
            ->create([
                'enabled_email_notifications' => [NotificationFamily::APPLICATION_UPDATE->name],
                'enabled_in_app_notifications' => [NotificationFamily::APPLICATION_UPDATE->name],
            ]);
        assertEqualsCanonicalizing([GcNotifyEmailChannel::class, 'database'], $this->fixtureNotification->via($user));
    }

    // respects each user's notification preferences
    public function testRespectsNotificationPreferencesBoth(): void
    {
        $user = User::factory()
            ->create([
                'enabled_email_notifications' => [NotificationFamily::JOB_ALERT->name],
                'enabled_in_app_notifications' => [NotificationFamily::JOB_ALERT->name],
            ]);
        assertEquals([], $this->fixtureNotification->via($user));
    }

    // respects each user's notification preferences
    public function testRespectsNotificationPreferencesJustEmail(): void
    {
        $user = User::factory()
            ->create([
                'enabled_email_notifications' => [NotificationFamily::APPLICATION_UPDATE->name],
                'enabled_in_app_notifications' => [NotificationFamily::JOB_ALERT->name],
            ]);
        assertEquals([GcNotifyEmailChannel::class], $this->fixtureNotification->via($user));
    }

    // respects each user's notification preferences
    public function testRespectsNotificationPreferencesJustInApp(): void
    {
        $user = User::factory()
            ->create([
                'enabled_email_notifications' => [NotificationFamily::JOB_ALERT->name],
                'enabled_in_app_notifications' => [NotificationFamily::APPLICATION_UPDATE->name],
            ]);
        assertEquals(['database'], $this->fixtureNotification->via($user));
    }

    // Build the notification and send it to the live GC Notify service
    public function testCanSendGcNotify(): void
    {
        if (! config('notify.client.apiKey')) {
            $this->markTestSkipped('API key not found');
        }

        $user = User::factory()
            ->create([
                'email' => config('notify.smokeTest.emailAddress'),
                'enabled_email_notifications' => [NotificationFamily::APPLICATION_UPDATE->name],
                'enabled_in_app_notifications' => [NotificationFamily::JOB_ALERT->name],
            ]);

        $user->notify($this->fixtureNotification);
        $exceptionThrown = false;

        assertFalse($exceptionThrown);
    }

    // builds GC Notify email message correctly in English
    public function testSetsGcNotifyEmailFieldsCorrectlyEn(): void
    {
        $user = User::factory()
            ->create([
                'first_name' => 'firstname',
                'email' => 'example@example.org',
                'preferred_lang' => 'en',
            ]);

        $message = $this->fixtureNotification->toGcNotifyEmail($user);

        assertEquals(config('notify.templates.application_status_changed_en'), $message->templateId);
        assertEquals([
            'applicant name' => 'firstname',
            'opportunity title' => 'poolNameEn'],
            $message->messageVariables);
    }

    // builds GC Notify email message correctly in French
    public function testSetsGcNotifyEmailFieldsCorrectlyFr(): void
    {
        $user = User::factory()
            ->create([
                'first_name' => 'firstname',
                'email' => 'example@example.org',
                'preferred_lang' => 'fr',
            ]);

        $message = $this->fixtureNotification->toGcNotifyEmail($user);

        assertEquals(config('notify.templates.application_status_changed_fr'), $message->templateId);
        assertEquals([
            'applicant name' => 'firstname',
            'opportunity title' => 'poolNameFr'],
            $message->messageVariables);
    }

    // builds database message for in-app notification correctly
    public function testSavesDatabaseFieldsCorrectly(): void
    {
        $user = User::factory()
            ->create([
                'enabled_email_notifications' => [NotificationFamily::JOB_ALERT->name],
                'enabled_in_app_notifications' => [NotificationFamily::APPLICATION_UPDATE->name],
            ]);

        $user->notify($this->fixtureNotification);

        $notification = Notification::all()->sole();
        assertEquals([
            'poolName' => [
                'en' => 'poolNameEn',
                'fr' => 'poolNameFr',
            ],
        ], $notification->data
        );
    }
}
