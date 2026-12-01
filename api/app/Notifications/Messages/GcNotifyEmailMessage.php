<?php

namespace App\Notifications\Messages;

class GcNotifyEmailMessage
{
    /**
     * Create a new message instance.
     *
     * The recipient address(es) are not part of the message; they come from
     * the notification's toGcNotifyEmailAddresses() method.
     *
     * @return void
     */
    public function __construct(
        public string $templateId,
        public array $messageVariables) {}
}
