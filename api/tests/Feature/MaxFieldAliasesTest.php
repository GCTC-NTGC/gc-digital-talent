<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Nuwave\Lighthouse\Testing\MakesGraphQLRequests;
use Nuwave\Lighthouse\Testing\RefreshesSchemaCache;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;
use Tests\UsesUnprotectedGraphqlEndpoint;

class MaxFieldAliasesTest extends TestCase
{
    use MakesGraphQLRequests;
    use RefreshDatabase;
    use RefreshesSchemaCache;
    use UsesUnprotectedGraphqlEndpoint;

    public static function tooManyAliasesProvider(): array
    {
        return [
            'top-level list' => [
                '{ a: skills { id } b: skills { id } c: skills { id } d: skills { id } }',
                'Field "skills" cannot be requested under more than 3 aliases.',
            ],
            'nested scalar' => [
                '{ skills { a: id b: id c: id d: id } }',
                'Field "id" cannot be requested under more than 3 aliases.',
            ],
            'split across repeated parents' => [
                '{ skills { a: id b: id } skills { c: id d: id } }',
                'Field "id" cannot be requested under more than 3 aliases.',
            ],
            'split across fragments' => [
                '{ ...A ...B } fragment A on Query { a: skills { id } b: skills { id } } fragment B on Query { c: skills { id } d: skills { id } }',
                'Field "skills" cannot be requested under more than 3 aliases.',
            ],
            'enum label lookups' => [
                '{ '.self::enumLookups(51).' }',
                'Field "localizedEnumOptions" cannot be requested under more than 50 aliases.',
            ],
        ];
    }

    private static function enumLookups(int $count): string
    {
        return implode(' ', array_map(
            fn (int $i) => "e{$i}: localizedEnumOptions(enumName: \"Language\") { label { en } }",
            range(1, $count),
        ));
    }

    #[DataProvider('tooManyAliasesProvider')]
    public function testTooManyAliasesIsRejected(string $query, string $message): void
    {
        $this->graphQL($query)->assertGraphQLErrorMessage($message);
    }

    public static function allowedAliasesProvider(): array
    {
        return [
            'three aliases' => ['{ a: skills { id } b: skills { id } c: skills { id } }'],
            'enum label lookups' => ['{ '.self::enumLookups(14).' }'],
        ];
    }

    #[DataProvider('allowedAliasesProvider')]
    public function testQueryWithinAliasLimitIsAllowed(string $query): void
    {
        $this->graphQL($query)->assertGraphQLErrorFree();
    }

    public function testProtectedEndpointAllowsManyAliases(): void
    {
        Config::set('lighthouse.route.name', 'graphql-protected');

        $this->graphQL('{ a: skills { id } b: skills { id } c: skills { id } d: skills { id } }')->assertGraphQLErrorFree();
    }
}
