<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Nuwave\Lighthouse\GraphQL;
use Nuwave\Lighthouse\Support\Contracts\CreatesContext;
use Nuwave\Lighthouse\Testing\MakesGraphQLRequests;
use Nuwave\Lighthouse\Testing\RefreshesSchemaCache;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;
use Tests\UsesUnprotectedGraphqlEndpoint;

class NoListCyclesTest extends TestCase
{
    use MakesGraphQLRequests;
    use RefreshDatabase;
    use RefreshesSchemaCache;
    use UsesUnprotectedGraphqlEndpoint;

    public static function cyclicQueryProvider(): array
    {
        return [
            'skills and families' => [
                '{ skills { id families { id skills { id families { id } } } } }',
                'Field "SkillFamily.skills" cannot list Skill again inside Skill.',
            ],
            'communities and development programs' => [
                '{ communities { id associatedDevelopmentPrograms { id associatedCommunities { id } } } }',
                'Field "DevelopmentProgram.associatedCommunities" cannot list Community again inside Community.',
            ],
            'communities and work streams' => [
                '{ communities { id workStreams { id community { id workStreams { id } } } } }',
                'Field "Community.workStreams" cannot list WorkStream again inside WorkStream.',
            ],
            'through a fragment' => [
                '{ skills { ...F } } fragment F on Skill { families { skills { id } } }',
                'Field "SkillFamily.skills" cannot list Skill again inside Skill.',
            ],
        ];
    }

    #[DataProvider('cyclicQueryProvider')]
    public function testCyclicListQueryIsRejected(string $query, string $message): void
    {
        $this->graphQL($query)->assertGraphQLErrorMessage($message);
    }

    public static function allowedQueryProvider(): array
    {
        return [
            'list without a cycle' => ['{ skills { id families { id } } }'],
            'single object back to a type on the path' => ['{ communities { id workStreams { id community { id } } } }'],
        ];
    }

    #[DataProvider('allowedQueryProvider')]
    public function testQueryWithoutListCycleIsAllowed(string $query): void
    {
        $this->graphQL($query)->assertGraphQLErrorFree();
    }

    public function testProtectedEndpointAllowsListCycles(): void
    {
        Config::set('lighthouse.route.name', 'graphql-protected');

        $this->graphQL('{ skills { id families { id skills { id } } } }')->assertGraphQLErrorFree();
    }

    public function testRequestWithoutRouteAllowsListCycles(): void
    {
        // Run the query outside a web request, like a background job does.
        $context = $this->app->make(CreatesContext::class)->generate(request());

        $result = $this->app->make(GraphQL::class)
            ->executeQueryString('{ skills { id families { id skills { id } } } }', $context);

        $this->assertArrayNotHasKey('errors', $result);
    }
}
