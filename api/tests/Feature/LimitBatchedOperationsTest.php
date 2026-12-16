<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Nuwave\Lighthouse\Testing\MakesGraphQLRequests;
use Nuwave\Lighthouse\Testing\RefreshesSchemaCache;
use Tests\TestCase;
use Tests\UsesUnprotectedGraphqlEndpoint;

class LimitBatchedOperationsTest extends TestCase
{
    use MakesGraphQLRequests;
    use RefreshDatabase;
    use RefreshesSchemaCache;
    use UsesUnprotectedGraphqlEndpoint;

    private static function batch(int $size): array
    {
        return array_fill(0, $size, ['query' => '{ skills { id } }']);
    }

    public function testBatchWithinLimitIsAllowed(): void
    {
        $this->postGraphQL(self::batch(5))
            ->assertOk()
            ->assertJsonCount(5)
            ->assertJsonStructure(['*' => ['data' => ['skills']]]);
    }

    public function testBatchOverLimitIsRejected(): void
    {
        $this->postGraphQL(self::batch(6))
            ->assertStatus(400)
            ->assertJsonPath('errors.0.message', 'A batch cannot contain more than 5 operations.');
    }

    public function testBatchSentAsFileUploadIsCounted(): void
    {
        $this->multipartGraphQL(self::batch(6), [], [])
            ->assertStatus(400)
            ->assertJsonPath('errors.0.message', 'A batch cannot contain more than 5 operations.');
    }

    public function testProtectedEndpointAllowsLargerBatches(): void
    {
        Config::set('lighthouse.route.name', 'graphql-protected');

        $this->postGraphQL(self::batch(6))
            ->assertOk()
            ->assertJsonCount(6);
    }
}
