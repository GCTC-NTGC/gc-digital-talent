<?php

namespace Tests\Feature;

use App\Enums\ProvinceOrTerritory;
use App\Models\Location;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Nuwave\Lighthouse\Testing\MakesGraphQLRequests;
use Nuwave\Lighthouse\Testing\RefreshesSchemaCache;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;
use Tests\UsesProtectedGraphqlEndpoint;

class LocationTest extends TestCase
{
    use MakesGraphQLRequests;
    use RefreshDatabase;
    use RefreshesSchemaCache;
    use UsesProtectedGraphqlEndpoint;

    protected string $query = <<<'GRAPHQL'
        query Locations($whereGeneralSearch: String) {
            locations(whereGeneralSearch: $whereGeneralSearch) {
                id
                name { en fr }
                provinceTerritory { value }
            }
        }
        GRAPHQL;

    protected User $user;

    protected Location $halifax;

    protected Location $ottawa;

    protected Location $montreal;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);

        $this->user = User::factory()->create([
            'email' => 'location-searcher@test.com',
            'sub' => 'location-searcher@test.com',
        ]);

        $this->halifax = self::createLocation(ProvinceOrTerritory::NOVA_SCOTIA->name, 'Halifax');
        $this->ottawa = self::createLocation(ProvinceOrTerritory::ONTARIO->name, 'Ottawa');
        $this->montreal = self::createLocation(ProvinceOrTerritory::QUEBEC->name, 'Montréal');
    }

    private static function createLocation(string $province, string $city): Location
    {
        return Location::factory()->create([
            'province_territory' => $province,
            'name' => ['en' => $city.' (en)', 'fr' => $city.' (fr)'],
        ]);
    }

    private function searchLocations(?string $searchTerm): TestResponse
    {
        return $this->actingAs($this->user, 'api')
            ->graphQL($this->query, ['whereGeneralSearch' => $searchTerm]);
    }

    public function testReturnsEveryLocationWithoutASearchTerm(): void
    {
        $this->searchLocations(null)
            ->assertGraphQLErrorFree()
            ->assertJsonCount(3, 'data.locations');
    }

    public function testReturnsTheFieldsOfAMatchedLocation(): void
    {
        $this->searchLocations('Halifax')
            ->assertGraphQLErrorFree()
            ->assertExactJson([
                'data' => [
                    'locations' => [
                        [
                            'id' => $this->halifax->id,
                            'name' => ['en' => 'Halifax (en)', 'fr' => 'Halifax (fr)'],
                            'provinceTerritory' => ['value' => ProvinceOrTerritory::NOVA_SCOTIA->name],
                        ],
                    ],
                ],
            ]);
    }

    #[DataProvider('matchingSearchTermProvider')]
    public function testSearchMatchesOneLocation(string $searchTerm, string $expectedCity): void
    {
        $this->searchLocations($searchTerm)
            ->assertGraphQLErrorFree()
            ->assertJsonCount(1, 'data.locations')
            ->assertJsonFragment([
                'name' => ['en' => $expectedCity.' (en)', 'fr' => $expectedCity.' (fr)'],
            ]);
    }

    public static function matchingSearchTermProvider(): array
    {
        return [
            'part of a city name' => ['ottaw', 'Ottawa'],
            'a city name with an accent' => ['Montréal', 'Montréal'],
            'part of a province enum name' => ['NOVA_SCO', 'Halifax'],
            'a province name in English' => ['nova scotia', 'Halifax'],
            'a province name in French' => ['Nouvelle-Écosse', 'Halifax'],
            'a province name in French without accents' => ['nouvelle-ecosse', 'Halifax'],
        ];
    }

    public function testSearchMatchesNoLocation(): void
    {
        $this->searchLocations('Saskatchewan')
            ->assertGraphQLErrorFree()
            ->assertJsonCount(0, 'data.locations');
    }

    public function testSearchOmitsASoftDeletedLocation(): void
    {
        self::createLocation(ProvinceOrTerritory::NOVA_SCOTIA->name, 'Sydney')->delete();

        $this->searchLocations('Nova Scotia')
            ->assertGraphQLErrorFree()
            ->assertJsonCount(1, 'data.locations')
            ->assertJsonFragment(['id' => $this->halifax->id]);
    }
}
