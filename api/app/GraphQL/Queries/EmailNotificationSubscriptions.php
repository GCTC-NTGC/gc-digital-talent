<?php

namespace App\GraphQL\Queries;

use App\Enums\ErrorCode;
use App\Models\User;
use App\Support\UnsubscribeSignature;
use Illuminate\Validation\ValidationException;

final class EmailNotificationSubscriptions
{
    /**
     * The email addresses and enabled email notification families of the user named in a signed unsubscribe link.
     *
     * No authentication: the signature is the authorization.
     *
     * @return array{email: ?string, enabledEmailNotifications: string[], workEmail: ?string, enabledWorkEmailNotifications: string[]}
     */
    public function __invoke($_, array $args): array
    {
        $user = UnsubscribeSignature::findUser($args['userId'], $args['signature']);

        if (! $user) {
            throw ValidationException::withMessages(['signature' => ErrorCode::UNSUBSCRIBE_LINK_INVALID->name]);
        }

        return self::forUser($user);
    }

    /**
     * The work email is left out unless verified, because an unverified one receives no notifications.
     *
     * @return array{email: ?string, enabledEmailNotifications: string[], workEmail: ?string, enabledWorkEmailNotifications: string[]}
     */
    public static function forUser(User $user): array
    {
        $workEmailVerified = (bool) $user->has_a_verified_work_email_address;

        return [
            'email' => $user->email,
            'enabledEmailNotifications' => array_values($user->enabled_email_notifications ?? []),
            'workEmail' => $workEmailVerified ? $user->work_email : null,
            'enabledWorkEmailNotifications' => $workEmailVerified
                ? array_values($user->enabled_work_email_notifications ?? [])
                : [],
        ];
    }
}
