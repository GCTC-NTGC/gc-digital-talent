<?php

namespace App\Support;

use RuntimeException;

/**
 * Signs and verifies unauthenticated "unsubscribe from email notifications" links.
 *
 * The signature is an HMAC of the user ID, keyed with the application key.
 * The ID is normalized first, so a change of case in the link still verifies.
 * Links do not expire and nothing is stored, so rotating APP_KEY invalidates every issued link.
 */
class Signature
{
    /**
     * Ties the signature to unsubscribing a user by ID, so it can't be reused by any other signed link type.
     */
    private const PURPOSE_UNSUBSCRIBE_USER = 'unsubscribe-user';

    public static function signUnsubscribeUser(string $userId): string
    {
        return hash_hmac('sha256', self::PURPOSE_UNSUBSCRIBE_USER.'|'.self::normalizeUserId($userId), self::key());
    }

    public static function verifyUnsubscribeUser(string $userId, string $signature): bool
    {
        return hash_equals(self::signUnsubscribeUser($userId), $signature);
    }

    /**
     * User IDs are UUIDs, which compare case-insensitively.
     */
    public static function normalizeUserId(string $userId): string
    {
        return mb_strtolower(trim($userId));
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
