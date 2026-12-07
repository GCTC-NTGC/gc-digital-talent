<?php

namespace App\GraphQL\Queries;

use App\Enums\ErrorCode;
use App\Support\UnsubscribeSignature;
use Illuminate\Validation\ValidationException;

final class EmailNotificationSubscriptions
{
    /**
     * The contact email address and enabled email notification families of the user named in a signed unsubscribe link.
     *
     * No authentication: the signature is the authorization.
     *
     * @return array{email: ?string, enabledEmailNotifications: string[]}
     */
    public function __invoke($_, array $args): array
    {
        $user = UnsubscribeSignature::findUser($args['userId'], $args['signature']);

        if (! $user) {
            throw ValidationException::withMessages(['signature' => ErrorCode::UNSUBSCRIBE_LINK_INVALID->name]);
        }

        return [
            'email' => $user->email,
            'enabledEmailNotifications' => array_values($user->enabled_email_notifications ?? []),
        ];
    }
}
