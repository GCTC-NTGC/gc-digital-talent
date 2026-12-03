<?php

namespace App\GraphQL\Mutations;

use App\Enums\ErrorCode;
use App\Models\User;
use App\Support\UnsubscribeSignature;
use Illuminate\Validation\ValidationException;

final class UnsubscribeFromAllEmailNotifications
{
    /**
     * Turns off every email notification for the user named in a signed unsubscribe link.
     *
     * No authentication: the signature is the authorization.
     * A bad signature and a missing user give the same error, so a link reveals nothing about which users exist.
     */
    public function __invoke($_, array $args): bool
    {
        $userId = $args['userId'];

        $user = UnsubscribeSignature::verify($userId, $args['signature'])
            ? User::find($userId)
            : null;

        if (! $user) {
            throw ValidationException::withMessages(['signature' => ErrorCode::UNSUBSCRIBE_LINK_INVALID->name]);
        }

        $user->enabled_email_notifications = [];
        $user->save();

        return true;
    }
}
