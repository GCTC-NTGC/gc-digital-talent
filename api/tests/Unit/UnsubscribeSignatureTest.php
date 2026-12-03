<?php

namespace Tests\Unit;

use App\Support\UnsubscribeSignature;
use RuntimeException;
use Tests\TestCase;

class UnsubscribeSignatureTest extends TestCase
{
    private const USER_ID = '9f1c2b3a-0000-4000-8000-000000000001';

    private const OTHER_USER_ID = '9f1c2b3a-0000-4000-8000-000000000002';

    public function testSignatureVerifiesForSameUser()
    {
        $signature = UnsubscribeSignature::sign(self::USER_ID);

        $this->assertTrue(UnsubscribeSignature::verify(self::USER_ID, $signature));
    }

    public function testSignatureIsDeterministic()
    {
        $this->assertSame(
            UnsubscribeSignature::sign(self::USER_ID),
            UnsubscribeSignature::sign(self::USER_ID)
        );
    }

    public function testSignatureDoesNotVerifyForAnotherUser()
    {
        $signature = UnsubscribeSignature::sign(self::USER_ID);

        $this->assertFalse(UnsubscribeSignature::verify(self::OTHER_USER_ID, $signature));
    }

    public function testTamperedSignatureDoesNotVerify()
    {
        $signature = UnsubscribeSignature::sign(self::USER_ID);
        $tampered = substr($signature, 0, -1).($signature[-1] === 'a' ? 'b' : 'a');

        $this->assertFalse(UnsubscribeSignature::verify(self::USER_ID, $tampered));
        $this->assertFalse(UnsubscribeSignature::verify(self::USER_ID, ''));
    }

    public function testSignatureIsNotAPlainHashOfTheUserId()
    {
        $signature = UnsubscribeSignature::sign(self::USER_ID);

        $this->assertNotSame(hash('sha256', self::USER_ID), $signature);
        $this->assertNotSame(hash('sha256', 'unsubscribe-all|'.self::USER_ID), $signature);
    }

    public function testChangingAppKeyInvalidatesSignature()
    {
        $signature = UnsubscribeSignature::sign(self::USER_ID);

        config(['app.key' => 'base64:'.base64_encode(random_bytes(32))]);

        $this->assertFalse(UnsubscribeSignature::verify(self::USER_ID, $signature));
    }

    public function testMissingAppKeyThrows()
    {
        config(['app.key' => null]);

        $this->expectException(RuntimeException::class);
        UnsubscribeSignature::sign(self::USER_ID);
    }
}
