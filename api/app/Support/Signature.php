<?php

namespace App\Support;

use RuntimeException;

/**
 * Signs and verifies unauthenticated "unsubscribe from email notifications" links.
 *
 * The signature is an HMAC of the email address, keyed with the application key.
 * The address is normalized first, so a change of case in the link still verifies.
 * Links do not expire and nothing is stored, so rotating APP_KEY invalidates every issued link.
 */
class Signature
{
    /**
     * Ties the signature to unsubscribing by email address, so it can't be reused by any other signed link type.
     */
    private const PURPOSE_UNSUBSCRIBE_EMAIL = 'unsubscribe-email';

    public static function signUnsubscribeEmail(string $email): string
    {
        return hash_hmac('sha256', self::PURPOSE_UNSUBSCRIBE_EMAIL.'|'.self::normalizeEmail($email), self::key());
    }

    public static function verifyUnsubscribeEmail(string $email, string $signature): bool
    {
        return hash_equals(self::signUnsubscribeEmail($email), $signature);
    }

    public static function normalizeEmail(string $email): string
    {
        return mb_strtolower(trim($email));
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
