<?php

namespace App\GraphQL\Mutations;

use App\Enums\ErrorCode;
use App\Models\User;
use App\Support\UnsubscribeSignature;
use Illuminate\Validation\ValidationException;

final class UnsubscribeFromEmailNotifications
{
    /**
     * Turns off the chosen notification families, on both the contact and work email, for the user named in a signed unsubscribe link.
     *
     * No authentication: the signature is the authorization.
     * It can only remove families, so a leaked link can't subscribe anyone to anything.
     * It returns nothing about the user, so a leaked link reveals nothing either.
     */
    public function __invoke($_, array $args): bool
    {
        // Verify before the lookup so a bad signature and an unknown user look the same,
        // and a link reveals nothing about which users exist.
        $user = UnsubscribeSignature::verify($args['userId'], $args['signature'])
            ? User::find($args['userId'])
            : null;

        if (! $user) {
            throw ValidationException::withMessages(['signature' => ErrorCode::UNSUBSCRIBE_LINK_INVALID->name]);
        }

        // System messages always go to the contact email whatever its setting, so removing one only affects the work email.
        $user->enabled_email_notifications = array_values(
            array_diff($user->enabled_email_notifications ?? [], $args['families'])
        );
        $user->enabled_work_email_notifications = array_values(
            array_diff($user->enabled_work_email_notifications ?? [], $args['families'])
        );
        $user->save();

        return true;
    }
}
