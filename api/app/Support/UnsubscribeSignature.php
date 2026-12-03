<?php

namespace App\Support;

use RuntimeException;

/**
 * Signs and verifies unauthenticated "unsubscribe from all email notifications" links.
 *
 * The signature is an HMAC of the user id, keyed with the application key.
 * Links do not expire and nothing is stored, so rotating APP_KEY invalidates every issued link.
 */
class UnsubscribeSignature
{
    /**
     * Ties the signature to this one purpose, so it can't be reused by any other signed link type.
     */
    private const PURPOSE = 'unsubscribe-all';

    public static function sign(string $userId): string
    {
        return hash_hmac('sha256', self::PURPOSE.'|'.$userId, self::key());
    }

    public static function verify(string $userId, string $signature): bool
    {
        return hash_equals(self::sign($userId), $signature);
    }

    private static function key(): string
    {
        $key = config('app.key');

        if (empty($key)) {
            throw new RuntimeException('Application key is not set.');
        }

        return $key;
    }
}
