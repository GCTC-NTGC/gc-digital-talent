<?php

namespace Tests\Unit\Notifications;

use App\Support\Signature;
use RuntimeException;
use Tests\TestCase;

class SignatureTest extends TestCase
{
    private const USER_ID = '9b8f5c1e-3a2d-4f6b-8c7e-1d2a3b4c5d6e';

    private const OTHER_USER_ID = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';

    public function testSignatureVerifiesForSameUser()
    {
        $signature = Signature::signUnsubscribeUser(self::USER_ID);

        $this->assertTrue(Signature::verifyUnsubscribeUser(self::USER_ID, $signature));
    }

    public function testSignatureIgnoresCaseAndSurroundingWhitespace()
    {
        $signature = Signature::signUnsubscribeUser(self::USER_ID);

        $this->assertTrue(Signature::verifyUnsubscribeUser(' '.strtoupper(self::USER_ID).' ', $signature));
    }

    public function testSignatureIsDeterministic()
    {
        $this->assertSame(
            Signature::signUnsubscribeUser(self::USER_ID),
            Signature::signUnsubscribeUser(self::USER_ID)
        );
    }

    public function testSignatureDoesNotVerifyForAnotherUser()
    {
        $signature = Signature::signUnsubscribeUser(self::USER_ID);

        $this->assertFalse(Signature::verifyUnsubscribeUser(self::OTHER_USER_ID, $signature));
    }

    public function testTamperedSignatureDoesNotVerify()
    {
        $signature = Signature::signUnsubscribeUser(self::USER_ID);
        $tampered = substr($signature, 0, -1).($signature[-1] === 'a' ? 'b' : 'a');

        $this->assertFalse(Signature::verifyUnsubscribeUser(self::USER_ID, $tampered));
        $this->assertFalse(Signature::verifyUnsubscribeUser(self::USER_ID, ''));
    }

    public function testSignatureIsNotAPlainHashOfTheUserId()
    {
        $signature = Signature::signUnsubscribeUser(self::USER_ID);

        $this->assertNotSame(hash('sha256', self::USER_ID), $signature);
        $this->assertNotSame(hash('sha256', 'unsubscribe-user|'.self::USER_ID), $signature);
    }

    public function testChangingAppKeyInvalidatesSignature()
    {
        $signature = Signature::signUnsubscribeUser(self::USER_ID);

        config(['app.key' => 'base64:'.base64_encode(random_bytes(32))]);

        $this->assertFalse(Signature::verifyUnsubscribeUser(self::USER_ID, $signature));
    }

    public function testMissingAppKeyThrows()
    {
        config(['app.key' => null]);

        $this->expectException(RuntimeException::class);
        Signature::signUnsubscribeUser(self::USER_ID);
    }
}
