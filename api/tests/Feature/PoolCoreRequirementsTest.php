<?php

namespace Tests\Feature;

use App\Enums\ErrorCode;
use App\Enums\LandClaimAgreements;
use App\Enums\NumberOfPositions;
use App\Enums\OfficePresence;
use App\Enums\ProcessIntent;
use App\Enums\ProvinceOrTerritory;
use App\Models\Location;
use App\Models\Pool;
use App\Models\User;
use Closure;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Nuwave\Lighthouse\Testing\MakesGraphQLRequests;
use Nuwave\Lighthouse\Testing\RefreshesSchemaCache;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;
use Tests\UsesProtectedGraphqlEndpoint;

class PoolCoreRequirementsTest extends TestCase
{
    use MakesGraphQLRequests;
    use RefreshDatabase;
    use RefreshesSchemaCache;
    use UsesProtectedGraphqlEndpoint;

    protected string $mutation = <<<'GRAPHQL'
        mutation UpdateProcessCoreRequirements($id: UUID!, $pool: UpdateProcessCoreRequirementsInput!) {
            updateProcessCoreRequirements(id: $id, pool: $pool) {
                id
                processIntent { value }
                knownNumberOfPositions { value }
                numberOfPositions
                exceedsLocationLimit
                landClaimAgreements { value }
                officePresence { value }
                locations { id isMainOffice }
                mainOffice { id }
            }
        }
        GRAPHQL;

    protected User $processOperator;

    protected Pool $pool;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);

        $this->processOperator = User::factory()->create([
            'email' => 'process-operator@test.com',
            'sub' => 'process-operator@test.com',
        ]);

        $this->pool = Pool::factory()
            ->draft()
            ->withProcessOperators([$this->processOperator->id])
            ->create();
    }

    private static function createOffice(string $province = ProvinceOrTerritory::ONTARIO->name): Location
    {
        return Location::factory()->create(['province_territory' => $province]);
    }

    private function buildInput(array $overrides = []): array
    {
        return array_merge([
            'processIntent' => ProcessIntent::POOL_CANDIDATES->name,
            'officePresence' => [OfficePresence::HYBRID->name],
        ], $overrides);
    }

    private function updateCoreRequirements(array $input): TestResponse
    {
        return $this->actingAs($this->processOperator, 'api')
            ->graphQL($this->mutation, [
                'id' => $this->pool->id,
                'pool' => $input,
            ]);
    }

    public function testUpdatesEveryCoreRequirement(): void
    {
        $mainOffice = self::createOffice(ProvinceOrTerritory::NUNAVUT->name);

        $this->updateCoreRequirements($this->buildInput([
            'processIntent' => ProcessIntent::SPECIFIC_POSITIONS->name,
            'knownNumberOfPositions' => NumberOfPositions::SPECIFIED->name,
            'numberOfPositions' => 3,
            'exceedsLocationLimit' => true,
            'landClaimAgreements' => [LandClaimAgreements::NUNAVUT->name],
            'officePresence' => [
                OfficePresence::ON_SITE->name,
                OfficePresence::HYBRID->name,
            ],
            'locations' => [
                'sync' => [['id' => $mainOffice->id, 'isMainOffice' => true]],
            ],
        ]))
            ->assertGraphQLErrorFree()
            ->assertExactJson([
                'data' => [
                    'updateProcessCoreRequirements' => [
                        'id' => $this->pool->id,
                        'processIntent' => ['value' => ProcessIntent::SPECIFIC_POSITIONS->name],
                        'knownNumberOfPositions' => ['value' => NumberOfPositions::SPECIFIED->name],
                        'numberOfPositions' => 3,
                        'exceedsLocationLimit' => true,
                        'landClaimAgreements' => [['value' => LandClaimAgreements::NUNAVUT->name]],
                        'officePresence' => [
                            ['value' => OfficePresence::ON_SITE->name],
                            ['value' => OfficePresence::HYBRID->name],
                        ],
                        'locations' => [['id' => $mainOffice->id, 'isMainOffice' => true]],
                        'mainOffice' => ['id' => $mainOffice->id],
                    ],
                ],
            ]);
    }

    public function testSyncReplacesTheExistingLocations(): void
    {
        $firstOffice = self::createOffice();
        $secondOffice = self::createOffice();
        $thirdOffice = self::createOffice();

        $this->updateCoreRequirements($this->buildInput([
            'locations' => [
                'sync' => [
                    ['id' => $firstOffice->id, 'isMainOffice' => true],
                    ['id' => $secondOffice->id, 'isMainOffice' => false],
                ],
            ],
        ]))->assertGraphQLErrorFree();

        $this->updateCoreRequirements($this->buildInput([
            'locations' => [
                'sync' => [
                    ['id' => $secondOffice->id, 'isMainOffice' => false],
                    ['id' => $thirdOffice->id, 'isMainOffice' => true],
                ],
            ],
        ]))->assertGraphQLErrorFree();

        $this->pool->refresh();

        $this->assertEqualsCanonicalizing(
            [$secondOffice->id, $thirdOffice->id],
            $this->pool->locations->pluck('id')->all()
        );
        $this->assertEquals($thirdOffice->id, $this->pool->mainOffice->id);
    }

    #[DataProvider('invalidInputProvider')]
    public function testRejectsInvalidInput(Closure $buildOverrides, array $expectedKeys): void
    {
        $this->updateCoreRequirements($this->buildInput($buildOverrides()))
            ->assertGraphQLValidationKeys($expectedKeys);
    }

    public static function invalidInputProvider(): array
    {
        return [
            'process intent missing' => [
                fn () => ['processIntent' => null],
                ['pool.processIntent'],
            ],
            'office presence missing' => [
                fn () => ['officePresence' => null],
                ['pool.officePresence'],
            ],
            'number of positions missing for specific positions' => [
                fn () => [
                    'processIntent' => ProcessIntent::SPECIFIC_POSITIONS->name,
                    'locations' => [
                        'sync' => [['id' => self::createOffice()->id, 'isMainOffice' => true]],
                    ],
                ],
                ['pool.numberOfPositions'],
            ],
            'number of positions below zero' => [
                fn () => [
                    'processIntent' => ProcessIntent::SPECIFIC_POSITIONS->name,
                    'numberOfPositions' => -1,
                    'locations' => [
                        'sync' => [['id' => self::createOffice()->id, 'isMainOffice' => true]],
                    ],
                ],
                ['pool.numberOfPositions'],
            ],
            'duplicate location' => [
                function () {
                    $office = self::createOffice();

                    return [
                        'locations' => [
                            'sync' => [
                                ['id' => $office->id, 'isMainOffice' => true],
                                ['id' => $office->id, 'isMainOffice' => false],
                            ],
                        ],
                    ];
                },
                ['pool.locations.sync.0.id', 'pool.locations.sync.1.id'],
            ],
            'unknown location' => [
                fn () => [
                    'locations' => [
                        'sync' => [['id' => '6b4c8b3a-1f6d-4f7e-9c0a-2d3e4f5a6b7c', 'isMainOffice' => true]],
                    ],
                ],
                ['pool.locations.sync.0.id'],
            ],
            'territory agreements missing for a location in Yukon' => [
                fn () => [
                    'locations' => [
                        'sync' => [
                            [
                                'id' => self::createOffice(ProvinceOrTerritory::YUKON->name)->id,
                                'isMainOffice' => true,
                            ],
                        ],
                    ],
                ],
                ['pool.landClaimAgreements'],
            ],
            'duplicate land claim agreement' => [
                fn () => [
                    'landClaimAgreements' => [
                        LandClaimAgreements::YUKON->name,
                        LandClaimAgreements::YUKON->name,
                    ],
                ],
                ['pool.landClaimAgreements.0', 'pool.landClaimAgreements.1'],
            ],
        ];
    }

    #[DataProvider('invalidMainOfficeProvider')]
    public function testRejectsInvalidMainOffice(Closure $buildOverrides, string $expectedError): void
    {
        $this->updateCoreRequirements($this->buildInput($buildOverrides()))
            ->assertGraphQLValidationError('pool.locations.sync', $expectedError);
    }

    public static function invalidMainOfficeProvider(): array
    {
        return [
            'anticipatory without a main office' => [
                fn () => [
                    'processIntent' => ProcessIntent::ANTICIPATORY->name,
                    'locations' => [
                        'sync' => [['id' => self::createOffice()->id, 'isMainOffice' => false]],
                    ],
                ],
                ErrorCode::MAIN_OFFICE_REQUIRED->name,
            ],
            'specific positions without a main office' => [
                fn () => [
                    'processIntent' => ProcessIntent::SPECIFIC_POSITIONS->name,
                    'numberOfPositions' => 2,
                    'locations' => [
                        'sync' => [['id' => self::createOffice()->id, 'isMainOffice' => false]],
                    ],
                ],
                ErrorCode::MAIN_OFFICE_REQUIRED->name,
            ],
            'two main offices' => [
                fn () => [
                    'locations' => [
                        'sync' => [
                            ['id' => self::createOffice()->id, 'isMainOffice' => true],
                            ['id' => self::createOffice()->id, 'isMainOffice' => true],
                        ],
                    ],
                ],
                ErrorCode::MULTIPLE_MAIN_OFFICES->name,
            ],
        ];
    }

    #[DataProvider('validInputProvider')]
    public function testAcceptsValidInput(Closure $buildOverrides): void
    {
        $this->updateCoreRequirements($this->buildInput($buildOverrides()))
            ->assertGraphQLErrorFree();
    }

    public static function validInputProvider(): array
    {
        return [
            'pool candidates without locations' => [
                fn () => ['processIntent' => ProcessIntent::POOL_CANDIDATES->name],
            ],
            'location in Ontario without territory agreements' => [
                fn () => [
                    'locations' => [
                        'sync' => [
                            ['id' => self::createOffice()->id, 'isMainOffice' => true],
                        ],
                    ],
                ],
            ],
            'location in Yukon with a land claim agreement' => [
                fn () => [
                    'landClaimAgreements' => [LandClaimAgreements::YUKON->name],
                    'locations' => [
                        'sync' => [
                            [
                                'id' => self::createOffice(ProvinceOrTerritory::YUKON->name)->id,
                                'isMainOffice' => true,
                            ],
                        ],
                    ],
                ],
            ],
        ];
    }
}
