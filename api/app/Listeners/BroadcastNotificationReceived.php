<?php

namespace App\Listeners;

use App\Contracts\SubscriptionNotification;
use App\Events\UserNotificationReceived;
use App\Models\User;
use Illuminate\Notifications\Events\NotificationSent;
use Illuminate\Notifications\Notification;

class BroadcastNotificationReceived
{
    /**
     * Handle the event.
     *
     * @return void
     */
    public function handle(NotificationSent $event)
    {
        /** @var mixed $notifiable */
        $notifiable = $event->notifiable;

        if (! $notifiable instanceof User) {
            return;
        }

        /** @var Notification $notification */
        $notification = $event->notification;

        if (! $notification instanceof SubscriptionNotification) {
            return;
        }

        if (! isset($notifiable->id)) {
            return;
        }

        UserNotificationReceived::dispatch(
            $notifiable->receivesBroadcastNotificationsOn(),
            $notification->id,
            class_basename($notification),
        );
    }
}
