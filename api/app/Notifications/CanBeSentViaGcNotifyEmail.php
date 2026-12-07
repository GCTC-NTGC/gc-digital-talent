<?php

namespace App\Notifications;

use App\Models\User;
use App\Notifications\Messages\GcNotifyEmailMessage;

interface CanBeSentViaGcNotifyEmail
{
    public function toGcNotifyEmail(User $notifiable): GcNotifyEmailMessage;

    /**
     * The email addresses the message should be sent to.
     * One GC Notify request is sent per address.
     *
     * @return array<int, string>
     */
    public function toGcNotifyEmailAddresses(User $notifiable): array;
}
