<?php

namespace App\GraphQL\Mutations;

use App\Enums\ErrorCode;
use App\Support\UnsubscribeSignature;
use Illuminate\Validation\ValidationException;

final class UnsubscribeFromEmailNotifications
{
    /**
     * Turns off the chosen email notification families for the user named in a signed unsubscribe link.
     *
     * No authentication: the signature is the authorization.
     * It can only remove families, so a leaked link can't subscribe anyone to anything.
     *
     * @return array{email: ?string, enabledEmailNotifications: string[]}
     */
    public function __invoke($_, array $args): array
    {
        $user = UnsubscribeSignature::findUser($args['userId'], $args['signature']);

        if (! $user) {
            throw ValidationException::withMessages(['signature' => ErrorCode::UNSUBSCRIBE_LINK_INVALID->name]);
        }

        $user->enabled_email_notifications = array_values(
            array_diff($user->enabled_email_notifications ?? [], $args['families'])
        );
        $user->save();

        return [
            'email' => $user->email,
            'enabledEmailNotifications' => $user->enabled_email_notifications,
        ];
    }
}
