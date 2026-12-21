<?php

namespace App\Services;

use App\Contracts\ManagedIdentityService;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;

/* Interact with an Azure managed identity service. */
class AzureManagedIdentityService implements ManagedIdentityService
{
    /*
     * Retrieves identity values from Azure using a managed identity.
     * Not cached: post-deploy artisan steps run as root, and caching there leaves root-owned folders in the file cache.
     */
    protected function getIdentityValues(string $resource): array
    {
        $response = Http::withHeader('X-IDENTITY-HEADER', config('azure.managed_identity.header'))
            ->withQueryParameters([
                'api-version' => '2019-08-01',
                'resource' => $resource,
            ])
            ->get(config('azure.managed_identity.endpoint'))
            ->throwUnlessStatus(200);
        assert($response instanceof Response); // type narrow away PromiseInterface

        return $response->json();
    }

    /* Retrieve an access token from the identity service */
    public function getAccessToken(string $resource): string
    {
        $values = $this->getIdentityValues($resource);

        return $values['access_token'];
    }
}
