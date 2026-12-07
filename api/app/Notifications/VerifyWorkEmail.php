<?php

namespace App\Notifications;

use App\Enums\Language;
use App\Models\User;
use App\Notifications\Messages\GcNotifyEmailMessage;
use Error;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\Cache;
use Random\Randomizer;
use RuntimeException;

class VerifyWorkEmail extends Notification implements CanBeSentViaGcNotifyEmail
{
    use Queueable;

    public string $emailAddress;

    /**
     * Create a new notification instance.
     *
     * @param  string  $emailAddress  The new email address to set on the user.
     */
    public function __construct(string $emailAddress)
    {
        $this->emailAddress = $emailAddress;
    }

    /**
     * Get the notification's delivery channels.
     *
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return [GcNotifyEmailChannel::class];
    }

    /**
     * Get the email addresses to send the GC Notify message to.
     *
     * @return array<int, string>
     */
    public function toGcNotifyEmailAddresses(object $notifiable): array
    {
        return [$this->emailAddress];
    }

    /**
     * Get the GC Notify representation of the notification.
     */
    public function toGcNotifyEmail(object $notifiable): GcNotifyEmailMessage
    {
        if ($notifiable instanceof User) {
            $locale = $this->locale ?? $notifiable->preferredLocale();
            if (Language::EN->localeMatches($locale)) {
                $templateId = config('notify.templates.verify_email_en');
            } else {
                $templateId = config('notify.templates.verify_email_fr');
            }

            $message = new GcNotifyEmailMessage(
                $templateId,
                [
                    // if triggered during the onboarding flow the user might not have a first name yet
                    'person name' => $notifiable->first_name ?? $this->emailAddress,
                    'verification code' => $this->createVerificationCode($notifiable),
                ]
            );

            return $message;
        } else {
            throw new Error('Not implemented');
        }
    }

    /**
     * Get the cache key for where the token is stored
     */
    public static function tokenCacheKey(string $userId): string
    {
        throw_if(empty($userId), RuntimeException::class, 'Missing user ID');

        return "work-email-verification:$userId";
    }

    /**
     * Get the verification code for the given notifiable.
     *
     * @return string
     */
    protected function createVerificationCode(User $user)
    {
        $randomizer = new Randomizer();
        $code = $randomizer->getBytesFromString('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', 6);

        $token = [
            'code' => $code,
            'emailAddress' => $this->emailAddress,
        ];
        Cache::put(self::tokenCacheKey($user->id), $token, now()->addHours(2));

        return $code;
    }
}
