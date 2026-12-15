<?php

namespace Tests\Feature\Notifications;

use App\Enums\NotificationFamily;
use App\Models\User;
use App\Notifications\GcNotifyEmailChannel;
use App\Notifications\JobFilterAlert;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Lang;
use Tests\TestCase;

use function PHPUnit\Framework\assertEquals;
use function PHPUnit\Framework\assertFalse;

class JobFilterAlertTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);
    }

    // a notification listing pools 1 to $count
    private static function notificationWithPools(int $count): JobFilterAlert
    {
        return new JobFilterAlert(array_map(fn (int $number) => [
            'poolId' => (string) $number,
            'poolNameEn' => 'poolNameEn'.$number,
            'poolNameFr' => 'poolNameFr'.$number,
            'displayNameEn' => 'displayNameEn'.$number,
            'displayNameFr' => 'displayNameFr'.$number,
        ], range(1, $count)));
    }

    // sends by email only; in-app notifications come with #18922
    public function testSendsByEmailOnly(): void
    {
        $user = User::factory()
            ->create([
                'enabled_email_notifications' => [NotificationFamily::JOB_ALERT->name],
                'enabled_in_app_notifications' => [NotificationFamily::JOB_ALERT->name],
            ]);
        assertEquals([GcNotifyEmailChannel::class], self::notificationWithPools(1)->via($user));
    }

    // sends to the contact and verified work emails the user chose for job alerts
    public function testEmailAddressesFollowJobAlertPreferences(): void
    {
        $user = User::factory()
            ->create([
                'email' => 'contact@example.org',
                'work_email' => 'work@gc.ca',
                'work_email_verified_at' => Carbon::now(),
                'enabled_email_notifications' => [NotificationFamily::JOB_ALERT->name],
                'enabled_work_email_notifications' => [NotificationFamily::JOB_ALERT->name],
            ]);
        assertEquals(['contact@example.org', 'work@gc.ca'], self::notificationWithPools(1)->toGcNotifyEmailAddresses($user));
    }

    // sends nothing when the user chose emails for other notifications only
    public function testNoEmailAddressesWithoutJobAlertPreferences(): void
    {
        $user = User::factory()
            ->create([
                'email' => 'contact@example.org',
                'work_email' => 'work@gc.ca',
                'work_email_verified_at' => Carbon::now(),
                'enabled_email_notifications' => [NotificationFamily::APPLICATION_UPDATE->name],
                'enabled_work_email_notifications' => [NotificationFamily::APPLICATION_UPDATE->name],
            ]);
        assertEquals([], self::notificationWithPools(1)->toGcNotifyEmailAddresses($user));
    }

    // Build the notification and send it to the live GC Notify service, once for each of the four templates
    public function testCanSendGcNotify(): void
    {
        if (! config('notify.client.apiKey')) {
            $this->markTestSkipped('API key not found');
        }

        $user = User::factory()
            ->create([
                'email' => config('notify.smokeTest.emailAddress'),
                'enabled_email_notifications' => [NotificationFamily::JOB_ALERT->name],
            ]);

        foreach (['en', 'fr'] as $locale) {
            foreach ([1, 3] as $poolCount) {
                $user->notify(self::notificationWithPools($poolCount)->locale($locale));
            }
        }
        $exceptionThrown = false;

        assertFalse($exceptionThrown);
    }

    // builds GC Notify email message correctly in English, for one opportunity
    public function testSetsGcNotifyEmailFieldsCorrectlyEnSingle(): void
    {
        $user = User::factory()
            ->create([
                'first_name' => 'firstname',
                'email' => 'example@example.org',
                'preferred_lang' => 'en',
            ]);

        $message = self::notificationWithPools(1)->toGcNotifyEmail($user);

        assertEquals(config('notify.templates.job_filter_alert_single_en'), $message->templateId);
        assertEquals([
            'applicant name' => 'firstname',
            'job opportunity' => '[poolNameEn1]('.config('app.url').'/en/jobs/1)',
        ],
            $message->messageVariables);
    }

    // builds GC Notify email message correctly in French, for one opportunity
    public function testSetsGcNotifyEmailFieldsCorrectlyFrSingle(): void
    {
        $user = User::factory()
            ->create([
                'first_name' => 'firstname',
                'email' => 'example@example.org',
                'preferred_lang' => 'fr',
            ]);

        $message = self::notificationWithPools(1)->toGcNotifyEmail($user);

        assertEquals(config('notify.templates.job_filter_alert_single_fr'), $message->templateId);
        assertEquals([
            'applicant name' => 'firstname',
            'job opportunity' => '[poolNameFr1]('.config('app.url').'/fr/jobs/1)',
        ],
            $message->messageVariables);
    }

    // builds GC Notify email message correctly in English, for several opportunities
    public function testSetsGcNotifyEmailFieldsCorrectlyEnMultiple(): void
    {
        $user = User::factory()
            ->create([
                'first_name' => 'firstname',
                'email' => 'example@example.org',
                'preferred_lang' => 'en',
            ]);

        $message = self::notificationWithPools(3)->toGcNotifyEmail($user);

        assertEquals(config('notify.templates.job_filter_alert_multiple_en'), $message->templateId);
        assertEquals([
            'applicant name' => 'firstname',
            'formatted job count capitalized' => 'Three',
            'job list' => [
                '[poolNameEn1]('.config('app.url').'/en/jobs/1)',
                '[poolNameEn2]('.config('app.url').'/en/jobs/2)',
                '[poolNameEn3]('.config('app.url').'/en/jobs/3)',
            ],
        ],
            $message->messageVariables);
    }

    // builds GC Notify email message correctly in French, for several opportunities
    public function testSetsGcNotifyEmailFieldsCorrectlyFrMultiple(): void
    {
        $user = User::factory()
            ->create([
                'first_name' => 'firstname',
                'email' => 'example@example.org',
                'preferred_lang' => 'fr',
            ]);

        $message = self::notificationWithPools(3)->toGcNotifyEmail($user);

        assertEquals(config('notify.templates.job_filter_alert_multiple_fr'), $message->templateId);
        assertEquals([
            'applicant name' => 'firstname',
            'formatted job count capitalized' => Lang::get('common.three', [], 'fr'),
            'job list' => [
                '[poolNameFr1]('.config('app.url').'/fr/jobs/1)',
                '[poolNameFr2]('.config('app.url').'/fr/jobs/2)',
                '[poolNameFr3]('.config('app.url').'/fr/jobs/3)',
            ],
        ],
            $message->messageVariables);
    }

    // writes the job count as a word from two to nine, and as digits from ten
    public function testFormatsJobCountAsWordUpToNine(): void
    {
        $user = User::factory()
            ->create([
                'preferred_lang' => 'en',
            ]);

        foreach ([2 => 'Two', 9 => 'Nine', 10 => '10', 12 => '12'] as $count => $expected) {
            $message = self::notificationWithPools($count)->toGcNotifyEmail($user);
            assertEquals($expected, $message->messageVariables['formatted job count capitalized']);
        }
    }
}
