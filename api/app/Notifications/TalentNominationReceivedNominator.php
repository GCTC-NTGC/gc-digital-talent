<?php

namespace App\Notifications;

use App\Enums\Language;
use App\Models\TalentNomination;
use App\Models\User;
use App\Notifications\Messages\GcNotifyEmailMessage;
use App\Notifications\Utils\NominationUtils;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Notifications\Notification;

/**
 * A notification sent to the nominator (in case it is different from the submitter) to confirm that the nomination was received
 */
class TalentNominationReceivedNominator extends Notification implements CanBeSentViaGcNotifyEmail
{
    use Queueable;

    public ?string $eventNameEn;

    public ?string $eventNameFr;

    public ?string $submitterName;

    public ?string $nominatorName;

    public ?string $nominatorWorkEmail;

    public ?string $nomineeName;

    public bool $nominateForAdvancement;

    public bool $nominateForLateralMovement;

    public bool $nominateForDevelopmentPrograms;

    /**
     * Create a new notification instance.
     */
    public function __construct(
        TalentNomination $talentNomination
    ) {
        $talentNomination->loadMissing(['talentNominationEvent', 'submitter', 'nominator', 'nominee']);

        $this->eventNameEn = $talentNomination->talentNominationEvent?->name['en'];
        $this->eventNameFr = $talentNomination->talentNominationEvent?->name['fr'];
        $this->submitterName = $talentNomination->submitter?->full_name;
        $this->nominatorName = ! is_null($talentNomination->nominator_id)
            ? $talentNomination->nominator?->full_name
            : $talentNomination->nominator_fallback_name;
        $this->nominatorWorkEmail = ! is_null($talentNomination->nominator_id)
            ? $talentNomination->nominator?->work_email
            : $talentNomination->nominator_fallback_work_email;
        $this->nomineeName = $talentNomination->nominee?->full_name;
        $this->nominateForAdvancement = $talentNomination->nominate_for_advancement;
        $this->nominateForLateralMovement = $talentNomination->nominate_for_lateral_movement;
        $this->nominateForDevelopmentPrograms = $talentNomination->nominate_for_development_programs;
    }

    /**
     * Get the notification's delivery channels.
     *
     * @return array<int, string>
     */
    public function via(User|AnonymousNotifiable $notifiable): array
    {
        // Can't ignore system messages
        // $notificationFamily = NotificationFamily::SYSTEM_MESSAGE->name;

        // email-only notification
        return [GcNotifyEmailChannel::class];
    }

    /**
     * Get the email addresses to send the GC Notify message to.
     * Always sent to the work email
     *
     * @return array<int, string>
     */
    public function toGcNotifyEmailAddresses(User|AnonymousNotifiable $notifiable): array
    {
        return [$this->recipient($notifiable)['workEmail']];
    }

    /**
     * Get the GC Notify representation of the notification.
     */
    public function toGcNotifyEmail(User|AnonymousNotifiable $notifiable): GcNotifyEmailMessage
    {
        ['name' => $recipientName, 'locale' => $locale] = $this->recipient($notifiable);

        $message = match (true) {
            // English notification
            Language::EN->localeMatches($locale) => new GcNotifyEmailMessage(
                config('notify.templates.nomination_received_nominator_en'),
                [
                    'recipient name' => $recipientName,
                    'submitter name' => $this->submitterName,
                    'nominator name' => $this->nominatorName,
                    'nominee name' => $this->nomineeName,
                    'event name' => $this->eventNameEn,
                    'selected nomination options' => NominationUtils::combineNominationOptionDescriptions(
                        'en',
                        $this->nominateForAdvancement,
                        $this->nominateForLateralMovement,
                        $this->nominateForDevelopmentPrograms),
                ],
            ),
            // French notification
            Language::FR->localeMatches($locale) => new GcNotifyEmailMessage(
                config('notify.templates.nomination_received_nominator_fr'),
                [
                    'recipient name' => $recipientName,
                    'submitter name' => $this->submitterName,
                    'nominator name' => $this->nominatorName,
                    'nominee name' => $this->nomineeName,
                    'event name' => $this->eventNameFr,
                    'selected nomination options' => NominationUtils::combineNominationOptionDescriptions(
                        'fr',
                        $this->nominateForAdvancement,
                        $this->nominateForLateralMovement,
                        $this->nominateForDevelopmentPrograms),
                ],
            ),
            // Bilingual notification
            default => new GcNotifyEmailMessage(
                config('notify.templates.nomination_received_nominator_enfr'),
                [
                    'recipient name' => $recipientName,
                    'submitter name' => $this->submitterName,
                    'nominator name' => $this->nominatorName,
                    'nominee name' => $this->nomineeName,
                    'event name en' => $this->eventNameEn,
                    'event name fr' => $this->eventNameFr,
                    'selected nomination options en' => NominationUtils::combineNominationOptionDescriptions(
                        'en',
                        $this->nominateForAdvancement,
                        $this->nominateForLateralMovement,
                        $this->nominateForDevelopmentPrograms),
                    'selected nomination options fr' => NominationUtils::combineNominationOptionDescriptions(
                        'fr',
                        $this->nominateForAdvancement,
                        $this->nominateForLateralMovement,
                        $this->nominateForDevelopmentPrograms),
                ]
            ),
        };

        return $message;
    }

    /**
     * An anonymous notifiable is assumed to be the nominator and gets the bilingual template
     *
     * @return array{name: ?string, workEmail: ?string, locale: string}
     */
    private function recipient(User|AnonymousNotifiable $notifiable): array
    {
        return $notifiable instanceof User
            ? [
                'name' => $notifiable->full_name,
                'workEmail' => $notifiable->work_email,
                'locale' => $this->locale ?? $notifiable->preferredLocale(),
            ]
            : [
                'name' => $this->nominatorName,
                'workEmail' => $this->nominatorWorkEmail,
                'locale' => $this->locale ?? 'en-fr',
            ];
    }
}
