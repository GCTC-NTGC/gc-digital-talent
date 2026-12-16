<?php

namespace App\Notifications;

use App\Contracts\LowPriorityJob;
use App\Enums\Language;
use App\Enums\NotificationFamily;
use App\Models\User;
use App\Notifications\Messages\GcNotifyEmailMessage;
use App\Traits\HasNotificationFamilyChannels;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\Lang;

class JobFilterAlert extends Notification implements CanBeSentViaGcNotifyEmail, LowPriorityJob
{
    use HasNotificationFamilyChannels;
    use Queueable;

    /**
     * Create a new notification instance.
     *
     * @param  array<int, array{poolId: string, poolNameEn: string, poolNameFr: string, displayNameEn: string, displayNameFr: string}>  $pools
     */
    public function __construct(
        public array $pools,
    ) {}

    protected function family(): NotificationFamily
    {
        return NotificationFamily::JOB_ALERT;
    }

    /**
     * Get the notification's delivery channels.
     *
     * @return array<int, string>
     */
    public function via(User $notifiable): array
    {
        // return $this->familyChannels($notifiable); TODO in #18922
        return [GcNotifyEmailChannel::class];
    }

    /**
     * Get the array representation of the notification.
     * https://laravel.com/docs/10.x/notifications#formatting-database-notifications
     *
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return [];
    }

    /**
     * Get the GC Notify representation of the notification.
     */
    public function toGcNotifyEmail(User $notifiable): GcNotifyEmailMessage
    {
        $locale = $this->locale ?? $notifiable->preferredLocale();
        $isSingleOpportunity = count($this->pools) === 1;

        // ENGLISH
        if (Language::EN->localeMatches($locale)) {
            if ($isSingleOpportunity) {
                // One opportunity
                $message = new GcNotifyEmailMessage(
                    config('notify.templates.job_filter_alert_single_en'),
                    [
                        'applicant name' => $notifiable->first_name,
                        'job opportunity' => self::jobLink($this->pools[0], 'en'),
                    ]
                );
            } else {
                // Several opportunities

                // one link per pool; GC Notify shows a list value as bullet points
                $jobListEnglish = array_map(fn ($pool) => self::jobLink($pool, 'en'), $this->pools);

                $message = new GcNotifyEmailMessage(
                    config('notify.templates.job_filter_alert_multiple_en'),
                    [
                        'applicant name' => $notifiable->first_name,
                        'formatted job count capitalized' => self::integerToWordLocalized(count($this->pools), 'en'),
                        'job list' => $jobListEnglish,
                    ]
                );
            }
        }
        // FRENCH
        else {
            if ($isSingleOpportunity) {
                // One opportunity
                $message = new GcNotifyEmailMessage(
                    config('notify.templates.job_filter_alert_single_fr'),
                    [
                        'applicant name' => $notifiable->first_name,
                        'job opportunity' => self::jobLink($this->pools[0], 'fr'),
                    ]
                );
            } else {
                // Several opportunities

                // one link per pool; GC Notify shows a list value as bullet points
                $jobListFrench = array_map(fn ($pool) => self::jobLink($pool, 'fr'), $this->pools);

                $message = new GcNotifyEmailMessage(
                    config('notify.templates.job_filter_alert_multiple_fr'),
                    [
                        'applicant name' => $notifiable->first_name,
                        'formatted job count capitalized' => self::integerToWordLocalized(count($this->pools), 'fr'),
                        'job list' => $jobListFrench,
                    ]
                );
            }
        }

        return $message;
    }

    // words for 2-9; any other number comes back as digits
    private static function integerToWordLocalized(int $integer, string $lang): string
    {
        switch ($integer) {
            case 2:
                return Lang::get('common.two', [], $lang);
            case 3:
                return Lang::get('common.three', [], $lang);
            case 4:
                return Lang::get('common.four', [], $lang);
            case 5:
                return Lang::get('common.five', [], $lang);
            case 6:
                return Lang::get('common.six', [], $lang);
            case 7:
                return Lang::get('common.seven', [], $lang);
            case 8:
                return Lang::get('common.eight', [], $lang);
            case 9:
                return Lang::get('common.nine', [], $lang);
        }

        return (string) $integer;
    }

    // markdown link to the pool's job advertisement, in the given language
    private static function jobLink(array $pool, string $lang): string
    {
        $poolName = $lang === 'fr' ? $pool['poolNameFr'] : $pool['poolNameEn'];

        return '['.$poolName.']('.config('app.url').'/'.$lang.'/jobs/'.$pool['poolId'].')';
    }
}
