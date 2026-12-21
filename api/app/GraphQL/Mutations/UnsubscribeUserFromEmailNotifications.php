<?php

namespace App\GraphQL\Mutations;

use App\Enums\ErrorCode;
use App\Models\User;
use App\Support\Signature;
use Illuminate\Validation\ValidationException;

final class UnsubscribeUserFromEmailNotifications
{
    /**
     * Turns off the chosen notification families for the user named in a signed unsubscribe link.
     * Contact email and work email families are chosen separately; either may be left out to leave that address unchanged.
     *
     * No authentication: the signature is the authorization, and it must match the user ID.
     * It can only remove families, so a leaked link can't subscribe anyone to anything.
     * It returns nothing about the user, so a leaked link reveals nothing either.
     */
    public function __invoke($_, array $args): bool
    {
        // Verify before the lookup so a bad signature and an unknown user look the same,
        // and a link reveals nothing about which users exist.
        if (! Signature::verifyUnsubscribeUser($args['userId'], $args['signature'])) {
            throw self::invalidLink();
        }

        $user = User::find(Signature::normalizeUserId($args['userId']));

        if (! $user) {
            throw self::invalidLink();
        }

        if (! empty($args['contactEmailFamilies'])) {
            // System messages always go to the contact email whatever this setting says.
            $user->enabled_email_notifications = array_values(
                array_diff($user->enabled_email_notifications ?? [], $args['contactEmailFamilies'])
            );
        }

        if (! empty($args['workEmailFamilies'])) {
            $user->enabled_work_email_notifications = array_values(
                array_diff($user->enabled_work_email_notifications ?? [], $args['workEmailFamilies'])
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
