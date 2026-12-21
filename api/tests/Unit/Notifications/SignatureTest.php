<?php

namespace Tests\Unit\Notifications;

use App\Support\Signature;
use RuntimeException;
use Tests\TestCase;

class SignatureTest extends TestCase
{
    private const EMAIL = 'someone@example.org';

    private const OTHER_EMAIL = 'someone-else@example.org';

    private const USER_ID = '9b8f5c1e-3a2d-4f6b-8c7e-1d2a3b4c5d6e';

    private const OTHER_USER_ID = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';

    public function testSignatureVerifiesForSameEmail()
    {
        $signature = Signature::signUnsubscribeEmail(self::EMAIL);

        $this->assertTrue(Signature::verifyUnsubscribeEmail(self::EMAIL, $signature));
    }

    public function testSignatureIgnoresCaseAndSurroundingWhitespace()
    {
        $signature = Signature::signUnsubscribeEmail(self::EMAIL);

        $this->assertTrue(Signature::verifyUnsubscribeEmail(' SomeOne@Example.ORG ', $signature));
    }

    public function testSignatureIsDeterministic()
    {
        $this->assertSame(
            Signature::signUnsubscribeEmail(self::EMAIL),
            Signature::signUnsubscribeEmail(self::EMAIL)
        );
    }

    public function testSignatureDoesNotVerifyForAnotherEmail()
    {
        $signature = Signature::signUnsubscribeEmail(self::EMAIL);

        $this->assertFalse(Signature::verifyUnsubscribeEmail(self::OTHER_EMAIL, $signature));
    }

    public function testTamperedSignatureDoesNotVerify()
    {
        $signature = Signature::signUnsubscribeEmail(self::EMAIL);
        $tampered = substr($signature, 0, -1).($signature[-1] === 'a' ? 'b' : 'a');

        $this->assertFalse(Signature::verifyUnsubscribeEmail(self::EMAIL, $tampered));
        $this->assertFalse(Signature::verifyUnsubscribeEmail(self::EMAIL, ''));
    }

    public function testSignatureIsNotAPlainHashOfTheEmail()
    {
        $signature = Signature::signUnsubscribeEmail(self::EMAIL);

        $this->assertNotSame(hash('sha256', self::EMAIL), $signature);
        $this->assertNotSame(hash('sha256', 'unsubscribe-email|'.self::EMAIL), $signature);
    }

    public function testChangingAppKeyInvalidatesSignature()
    {
        $signature = Signature::signUnsubscribeEmail(self::EMAIL);

        config(['app.key' => 'base64:'.base64_encode(random_bytes(32))]);

        $this->assertFalse(Signature::verifyUnsubscribeEmail(self::EMAIL, $signature));
    }

    public function testMissingAppKeyThrows()
    {
        config(['app.key' => null]);

        $this->expectException(RuntimeException::class);
        Signature::signUnsubscribeEmail(self::EMAIL);
    }

    public function testUserSignatureVerifiesForSameUser()
    {
        $signature = Signature::signUnsubscribeUser(self::USER_ID);

        $this->assertTrue(Signature::verifyUnsubscribeUser(self::USER_ID, $signature));
        $this->assertTrue(Signature::verifyUnsubscribeUser(' '.strtoupper(self::USER_ID).' ', $signature));
    }

    public function testUserSignatureDoesNotVerifyForAnotherUser()
    {
        $signature = Signature::signUnsubscribeUser(self::USER_ID);

        $this->assertFalse(Signature::verifyUnsubscribeUser(self::OTHER_USER_ID, $signature));
    }

    public function testUserAndEmailSignaturesAreNotInterchangeable()
    {
        $this->assertFalse(Signature::verifyUnsubscribeEmail(self::USER_ID, Signature::signUnsubscribeUser(self::USER_ID)));
        $this->assertFalse(Signature::verifyUnsubscribeUser(self::EMAIL, Signature::signUnsubscribeEmail(self::EMAIL)));
    }
}
