<?php

namespace App\Notifications\Utils;

use App\Models\User;
use App\Support\Signature;

class UnsubscribeUtils
{
    public static function generateUserUrl(
        User $user
    ) {
        $query = http_build_query([
            'userId' => $user->id,
            'signature' => Signature::signUnsubscribeUser($user->id),
            'firstname' => $user->first_name,
            'hasWorkEmail' => $user->has_a_verified_work_email_address,
        ]);

        return config('app.url').'/'.$user->preferredLocale().'/notifications/unsubscribe?'.$query;

    }
}
