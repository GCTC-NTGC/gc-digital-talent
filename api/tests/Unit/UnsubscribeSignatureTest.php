<?php

namespace Tests\Unit;

use App\Support\UnsubscribeSignature;
use RuntimeException;
use Tests\TestCase;

class UnsubscribeSignatureTest extends TestCase
{
    private const EMAIL = 'someone@example.org';

    private const OTHER_EMAIL = 'someone-else@example.org';

    public function testSignatureVerifiesForSameEmail()
    {
        $signature = UnsubscribeSignature::sign(self::EMAIL);

        $this->assertTrue(UnsubscribeSignature::verify(self::EMAIL, $signature));
    }

    public function testSignatureIgnoresCaseAndSurroundingWhitespace()
    {
        $signature = UnsubscribeSignature::sign(self::EMAIL);

        $this->assertTrue(UnsubscribeSignature::verify(' SomeOne@Example.ORG ', $signature));
    }

    public function testSignatureIsDeterministic()
    {
        $this->assertSame(
            UnsubscribeSignature::sign(self::EMAIL),
            UnsubscribeSignature::sign(self::EMAIL)
        );
    }

    public function testSignatureDoesNotVerifyForAnotherEmail()
    {
        $signature = UnsubscribeSignature::sign(self::EMAIL);

        $this->assertFalse(UnsubscribeSignature::verify(self::OTHER_EMAIL, $signature));
    }

    public function testTamperedSignatureDoesNotVerify()
    {
        $signature = UnsubscribeSignature::sign(self::EMAIL);
        $tampered = substr($signature, 0, -1).($signature[-1] === 'a' ? 'b' : 'a');

        $this->assertFalse(UnsubscribeSignature::verify(self::EMAIL, $tampered));
        $this->assertFalse(UnsubscribeSignature::verify(self::EMAIL, ''));
    }

    public function testSignatureIsNotAPlainHashOfTheEmail()
    {
        $signature = UnsubscribeSignature::sign(self::EMAIL);

        $this->assertNotSame(hash('sha256', self::EMAIL), $signature);
        $this->assertNotSame(hash('sha256', 'unsubscribe|'.self::EMAIL), $signature);
    }

    public function testChangingAppKeyInvalidatesSignature()
    {
        $signature = UnsubscribeSignature::sign(self::EMAIL);

        config(['app.key' => 'base64:'.base64_encode(random_bytes(32))]);

        $this->assertFalse(UnsubscribeSignature::verify(self::EMAIL, $signature));
    }

    public function testMissingAppKeyThrows()
    {
        config(['app.key' => null]);

        $this->expectException(RuntimeException::class);
        UnsubscribeSignature::sign(self::EMAIL);
    }
}
