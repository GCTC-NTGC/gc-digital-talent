<?php

namespace App\Notifications\Concerns;

use App\Enums\NotificationFamily;
use App\Models\User;
use App\Notifications\GcNotifyEmailChannel;

/**
 * Picks delivery channels and email addresses for a notification based on the
 * user's per-family notification preferences.
 */
trait HasNotificationFamilyChannels
{
    abstract protected function family(): NotificationFamily;

    /**
     * @return array<int, string>
     */
    protected function familyChannels(User $notifiable): array
    {
        $family = $this->family();
        $enabledChannels = [];

        if (! empty($this->toGcNotifyEmailAddresses($notifiable))) {
            $enabledChannels[] = GcNotifyEmailChannel::class;
        }

        $inAppEnabled = $family == NotificationFamily::SYSTEM_MESSAGE
            || in_array($family->name, $notifiable->enabled_in_app_notifications ?? []);
        if ($inAppEnabled) {
            $enabledChannels[] = 'database';
        }

        return $enabledChannels;
    }

    /**
     * The email addresses the user wants this family of notification sent to.
     * GcNotifyEmailChannel removes a work email that duplicates the contact email.
     *
     * @return array<int, string>
     */
    public function toGcNotifyEmailAddresses(User $notifiable): array
    {
        $family = $this->family();
        $emailAddresses = [];

        $contactEmailEnabled = $family == NotificationFamily::SYSTEM_MESSAGE
            || in_array($family->name, $notifiable->enabled_email_notifications ?? []);
        if ($contactEmailEnabled && ! empty($notifiable->email)) {
            $emailAddresses[] = $notifiable->email;
        }

        if (in_array($family->name, $notifiable->enabled_work_email_notifications ?? [])
            && $notifiable->has_a_verified_work_email_address) {
            $emailAddresses[] = $notifiable->work_email;
        }

        return $emailAddresses;
    }
}
