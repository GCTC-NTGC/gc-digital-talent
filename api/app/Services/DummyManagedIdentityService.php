<?php

namespace App\Services;

use App\Contracts\ManagedIdentityService;

/* Fake managed identity service for testing */
class DummyManagedIdentityService implements ManagedIdentityService
{
    /* Shaped like a real Entra token (header.payload.signature) so callers can read its claims, e.g. the oid used as the Redis username. */
    public function getAccessToken(string $resource): string
    {
        $encode = fn (array $part) => rtrim(strtr(base64_encode((string) json_encode($part)), '+/', '-_'), '=');

        return $encode(['alg' => 'none']).'.'.$encode(['oid' => '00000000-0000-0000-0000-000000000000', 'aud' => $resource]).'.X';
    }
}
