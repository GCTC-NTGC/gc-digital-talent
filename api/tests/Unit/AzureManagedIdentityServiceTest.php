<?php

namespace Tests\Unit;

use App\Services\AzureManagedIdentityService;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AzureManagedIdentityServiceTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        config([
            'azure.managed_identity.endpoint' => 'http://identity.test/msi/token',
            'azure.managed_identity.header' => 'secret-header',
        ]);

        Http::fake([
            'identity.test/*' => fn (Request $request) => Http::response([
                'access_token' => 'token-for-'.$this->resource($request),
                // App Service returns this as a string
                'expires_on' => (string) now()->addDay()->timestamp,
            ]),
        ]);
    }

    protected function resource(Request $request): string
    {
        parse_str(parse_url($request->url(), PHP_URL_QUERY), $query);

        return $query['resource'];
    }

    public function testRequestsTokenForResource(): void
    {
        $token = (new AzureManagedIdentityService())->getAccessToken('https://redis.azure.com');

        $this->assertSame('token-for-https://redis.azure.com', $token);
        Http::assertSent(fn (Request $request) => $request->hasHeader('X-IDENTITY-HEADER', 'secret-header')
            && $this->resource($request) === 'https://redis.azure.com');
    }

    public function testDoesNotCacheToken(): void
    {
        $service = new AzureManagedIdentityService();

        $service->getAccessToken('https://redis.azure.com');
        $service->getAccessToken('https://redis.azure.com');

        Http::assertSentCount(2);
    }
}
