<?php

namespace App\Notifications;

use App\Contracts\LowPriorityJob;
use App\Jobs\GcNotifyApiRequest;
use Illuminate\Support\Facades\Log;

class GcNotifyEmailChannel
{
    /**
     * Send the given notification.
     *
     * Dispatches one GC Notify request for each distinct recipient address.
     */
    public function send(object $notifiable, CanBeSentViaGcNotifyEmail $notification): void
    {
        $emailAddresses = $this->resolveEmailAddresses($notifiable, $notification);

        if (empty($emailAddresses)) {
            return;
        }

        $message = $notification->toGcNotifyEmail($notifiable);

        if (! config('notify.client.apiKey')) {
            $errorMessage = 'GC Notify API key is missing.';
            Log::error($errorMessage);
            throw new \Exception($errorMessage);
        } elseif (! $message->templateId) {
            $errorMessage = 'GC Notify Template ID is missing.';
            Log::error($errorMessage);
            throw new \Exception($errorMessage);
        }

        $queue = $this->resolveQueuePriority($notification);
        foreach ($emailAddresses as $emailAddress) {
            GcNotifyApiRequest::dispatch($message, $emailAddress)->onQueue($queue);
        }
    }

    /**
     * Get the non-empty recipient addresses, without case-insensitive duplicates
     *
     * @return array<int, string>
     */
    private function resolveEmailAddresses(object $notifiable, CanBeSentViaGcNotifyEmail $notification): array
    {
        $emailAddresses = [];
        foreach ($notification->toGcNotifyEmailAddresses($notifiable) as $emailAddress) {
            if (! is_string($emailAddress) || trim($emailAddress) === '') {
                continue;
            }
            $key = mb_strtolower(trim($emailAddress));
            $emailAddresses[$key] ??= $emailAddress;
        }

        return array_values($emailAddresses);
    }

    /**
     * Get the queue name to dispatch the job to
     *
     * Send the job to the low priority queue worker
     * if it implements the low priority interface
     */
    private function resolveQueuePriority(CanBeSentViaGcNotifyEmail $notification): string
    {
        $queue = config('queue.name');

        if ($notification instanceof LowPriorityJob) {
            return $queue.LowPriorityJob::QUEUE_SUFFIX;
        }

        return $queue;
    }
}
