<?php

namespace App\Notifications;

use App\Contracts\LowPriorityJob;
use App\Enums\Language;
use App\Enums\NotificationFamily;
use App\Models\User;
use App\Notifications\Concerns\HasNotificationFamilyChannels;
use App\Notifications\Messages\GcNotifyEmailMessage;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class NewJobPosted extends Notification implements CanBeSentViaGcNotifyEmail, LowPriorityJob
{
    use HasNotificationFamilyChannels;
    use Queueable;

    /**
     * Create a new notification instance.
     */
    public function __construct(
        public string $poolNameEn,
        public string $poolNameFr,
        public string $poolId,
        public string $displayNameEn,
        public string $displayNameFr,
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
        return $this->familyChannels($notifiable);
    }

    /**
     * Get the array representation of the notification.
     * https://laravel.com/docs/10.x/notifications#formatting-database-notifications
     *
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return [
            'displayName' => [
                'en' => $this->displayNameEn,
                'fr' => $this->displayNameFr,
            ],
            'poolId' => $this->poolId,
        ];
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
                config('notify.templates.new_job_posted_en'),
                [
                    'applicant name' => $notifiable->first_name,
                    'opportunity title' => $this->poolNameEn,
                    'job advertisement link' => config('app.url').'/en/jobs/'.$this->poolId,
                ]
            );
        } else {
            // French notification
            $message = new GcNotifyEmailMessage(
                config('notify.templates.new_job_posted_fr'),
                [
                    'applicant name' => $notifiable->first_name,
                    'opportunity title' => $this->poolNameFr,
                    'job advertisement link' => config('app.url').'/fr/jobs/'.$this->poolId,
                ]
            );
        }

        return $message;
    }
}
