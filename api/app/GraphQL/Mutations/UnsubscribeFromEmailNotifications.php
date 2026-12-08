<?php

namespace App\GraphQL\Mutations;

use App\Enums\ErrorCode;
use App\Models\User;
use App\Support\UnsubscribeSignature;
use Illuminate\Validation\ValidationException;

final class UnsubscribeFromEmailNotifications
{
    /**
     * Turns off the chosen notification families for the email address named in a signed unsubscribe link.
     * If the address is a contact email, its contact email settings change; if it is a work email, its work email settings change.
     *
     * No authentication: the signature is the authorization, and it must match the email address.
     * It can only remove families, so a leaked link can't subscribe anyone to anything.
     * It returns nothing about the user, so a leaked link reveals nothing either.
     */
    public function __invoke($_, array $args): bool
    {
        // Verify before the lookup so a bad signature and an unknown address look the same,
        // and a link reveals nothing about which addresses exist.
        if (! UnsubscribeSignature::verify($args['email'], $args['signature'])) {
            throw self::invalidLink();
        }

        $email = UnsubscribeSignature::normalize($args['email']);
        $families = $args['families'];

        $user = User::whereRaw('lower(email) = ?', [$email])
            ->orWhereRaw('lower(work_email) = ?', [$email])
            ->first();

        if (! $user) {
            throw self::invalidLink();
        }

        if (mb_strtolower($user->email ?? '') === $email) {
            // System messages always go to the contact email whatever this setting says.
            $user->enabled_email_notifications = array_values(
                array_diff($user->enabled_email_notifications ?? [], $families)
            );
        }

        if (mb_strtolower($user->work_email ?? '') === $email) {
            $user->enabled_work_email_notifications = array_values(
                array_diff($user->enabled_work_email_notifications ?? [], $families)
            );
        }

        $user->save();

        return true;
    }

    private static function invalidLink(): ValidationException
    {
        return ValidationException::withMessages(['signature' => ErrorCode::UNSUBSCRIBE_LINK_INVALID->name]);
    }
}
