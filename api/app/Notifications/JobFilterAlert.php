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
        // in-app in #18922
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

        if (Language::EN->localeMatches($locale)) {
            // English notification
            $message = new GcNotifyEmailMessage(
                config('notify.templates.pending_template_en'),
                [
                    'applicant name' => $notifiable->first_name,
                    'placeholder blob' => $this->pools,
                    // reference for formatting english links
                    // 'opportunity title' => $this->poolNameEn,
                    // 'job advertisement link' => config('app.url').'/en/jobs/'.$this->poolId,
                ]
            );
        } else {
            // French notification
            $message = new GcNotifyEmailMessage(
                config('notify.templates.pending_template_fr'),
                [
                    'applicant name' => $notifiable->first_name,
                    'placeholder blob' => $this->pools,
                    // reference for formatting french links
                    // 'opportunity title' => $this->poolNameFr,
                    // 'job advertisement link' => config('app.url').'/fr/jobs/'.$this->poolId,
                ]
            );
        }

        return $message;
    }
}
