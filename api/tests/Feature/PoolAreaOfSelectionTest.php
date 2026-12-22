<?php

namespace Tests\Feature;

use App\Enums\AreaOfSelectionCriteria;
use App\Enums\AreaOfSelectionExclusionReason;
use App\Enums\AreaOfSelectionScope;
use App\Enums\IndeterminateType;
use App\Enums\PositionDuration;
use App\Enums\SelectionScope;
use App\Enums\SpecificStaffingType;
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

class PoolAreaOfSelectionTest extends TestCase
{
    use MakesGraphQLRequests;
    use RefreshDatabase;
    use RefreshesSchemaCache;
    use UsesProtectedGraphqlEndpoint;

    protected string $mutation = <<<'GRAPHQL'
        mutation UpdateProcessAreaOfSelection($id: UUID!, $pool: UpdateProcessAreaOfSelectionInput!) {
            updateProcessAreaOfSelection(id: $id, pool: $pool) {
                id
                selectionScope { value }
                areaOfSelectionScope { value }
                areaOfSelectionExclusionReason { value }
                areaOfSelectionCriteria { value }
                includesSlidingArea
                customAreaOfSelection { en fr }
                positionDuration { value }
                indeterminateType { value }
                specificStaffingType { value }
                employmentLengthYears
                employmentLengthMonths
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

    private function buildInput(array $overrides = []): array
    {
        return array_merge([
            'selectionScope' => SelectionScope::EXTERNAL->name,
            'areaOfSelectionScope' => AreaOfSelectionScope::NATIONAL->name,
            'positionDuration' => [PositionDuration::PERMANENT->name],
            'indeterminateType' => [IndeterminateType::APPOINTMENT->name],
        ], $overrides);
    }

    private function updateAreaOfSelection(array $input): TestResponse
    {
        return $this->actingAs($this->processOperator, 'api')
            ->graphQL($this->mutation, [
                'id' => $this->pool->id,
                'pool' => $input,
            ]);
    }

    public function testUpdatesEveryAreaOfSelectionField(): void
    {
        $this->updateAreaOfSelection($this->buildInput([
            'selectionScope' => SelectionScope::INTERNAL->name,
            'areaOfSelectionScope' => AreaOfSelectionScope::EXCEPTION->name,
            'areaOfSelectionExclusionReason' => AreaOfSelectionExclusionReason::SEASONAL->name,
            'areaOfSelectionCriteria' => [AreaOfSelectionCriteria::GEOGRAPHIC->name],
            'includesSlidingArea' => true,
            'customAreaOfSelection' => ['en' => 'Area en', 'fr' => 'Area fr'],
            'positionDuration' => [
                PositionDuration::PERMANENT->name,
                PositionDuration::TEMPORARY->name,
            ],
            'indeterminateType' => [
                IndeterminateType::APPOINTMENT->name,
                IndeterminateType::DEPLOYMENT->name,
            ],
            'specificStaffingType' => [SpecificStaffingType::ACTING->name],
            'employmentLengthYears' => 2,
            'employmentLengthMonths' => 6,
        ]))
            ->assertGraphQLErrorFree()
            ->assertExactJson([
                'data' => [
                    'updateProcessAreaOfSelection' => [
                        'id' => $this->pool->id,
                        'selectionScope' => ['value' => SelectionScope::INTERNAL->name],
                        'areaOfSelectionScope' => ['value' => AreaOfSelectionScope::EXCEPTION->name],
                        'areaOfSelectionExclusionReason' => ['value' => AreaOfSelectionExclusionReason::SEASONAL->name],
                        'areaOfSelectionCriteria' => [['value' => AreaOfSelectionCriteria::GEOGRAPHIC->name]],
                        'includesSlidingArea' => true,
                        'customAreaOfSelection' => ['en' => 'Area en', 'fr' => 'Area fr'],
                        'positionDuration' => [
                            ['value' => PositionDuration::PERMANENT->name],
                            ['value' => PositionDuration::TEMPORARY->name],
                        ],
                        'indeterminateType' => [
                            ['value' => IndeterminateType::APPOINTMENT->name],
                            ['value' => IndeterminateType::DEPLOYMENT->name],
                        ],
                        'specificStaffingType' => [
                            ['value' => SpecificStaffingType::ACTING->name],
                        ],
                        'employmentLengthYears' => 2,
                        'employmentLengthMonths' => 6,
                    ],
                ],
            ]);
    }

    #[DataProvider('invalidInputProvider')]
    public function testRejectsInvalidInput(Closure $buildOverrides, array $expectedKeys): void
    {
        $this->updateAreaOfSelection($this->buildInput($buildOverrides()))
            ->assertGraphQLValidationKeys($expectedKeys);
    }

    public static function invalidInputProvider(): array
    {
        return [
            'selection scope missing' => [
                fn () => ['selectionScope' => null],
                ['pool.selectionScope'],
            ],
            'area of selection scope missing' => [
                fn () => ['areaOfSelectionScope' => null],
                ['pool.areaOfSelectionScope'],
            ],
            'position duration missing' => [
                fn () => ['positionDuration' => null],
                ['pool.positionDuration'],
            ],
            'exclusion reason and criteria and custom area missing for exception scope' => [
                fn () => ['areaOfSelectionScope' => AreaOfSelectionScope::EXCEPTION->name],
                [
                    'pool.areaOfSelectionExclusionReason',
                    'pool.areaOfSelectionCriteria',
                    'pool.customAreaOfSelection',
                ],
            ],
            'criteria and custom area missing for custom scope' => [
                fn () => ['areaOfSelectionScope' => AreaOfSelectionScope::CUSTOM->name],
                [
                    'pool.areaOfSelectionCriteria',
                    'pool.customAreaOfSelection',
                ],
            ],
            'english custom area missing' => [
                fn () => [
                    'areaOfSelectionScope' => AreaOfSelectionScope::CUSTOM->name,
                    'areaOfSelectionCriteria' => [AreaOfSelectionCriteria::GEOGRAPHIC->name],
                    'customAreaOfSelection' => ['fr' => 'Area fr'],
                ],
                ['pool.customAreaOfSelection.en'],
            ],
            'french custom area missing' => [
                fn () => [
                    'areaOfSelectionScope' => AreaOfSelectionScope::CUSTOM->name,
                    'areaOfSelectionCriteria' => [AreaOfSelectionCriteria::GEOGRAPHIC->name],
                    'customAreaOfSelection' => ['en' => 'Area en'],
                ],
                ['pool.customAreaOfSelection.fr'],
            ],
            'indeterminate type missing for permanent duration' => [
                fn () => [
                    'positionDuration' => [PositionDuration::PERMANENT->name],
                    'indeterminateType' => null,
                ],
                ['pool.indeterminateType'],
            ],
            'staffing type and employment length missing for temporary duration' => [
                fn () => [
                    'positionDuration' => [PositionDuration::TEMPORARY->name],
                    'indeterminateType' => null,
                ],
                [
                    'pool.specificStaffingType',
                    'pool.employmentLengthYears',
                    'pool.employmentLengthMonths',
                ],
            ],
            'duplicate position duration' => [
                fn () => [
                    'positionDuration' => [
                        PositionDuration::PERMANENT->name,
                        PositionDuration::PERMANENT->name,
                    ],
                ],
                ['pool.positionDuration.0', 'pool.positionDuration.1'],
            ],
            'employment length years below zero' => [
                fn () => [
                    'positionDuration' => [PositionDuration::TEMPORARY->name],
                    'indeterminateType' => null,
                    'specificStaffingType' => [SpecificStaffingType::ACTING->name],
                    'employmentLengthYears' => -1,
                    'employmentLengthMonths' => 6,
                ],
                ['pool.employmentLengthYears'],
            ],
            'employment length months above twelve' => [
                fn () => [
                    'positionDuration' => [PositionDuration::TEMPORARY->name],
                    'indeterminateType' => null,
                    'specificStaffingType' => [SpecificStaffingType::ACTING->name],
                    'employmentLengthYears' => 1,
                    'employmentLengthMonths' => 13,
                ],
                ['pool.employmentLengthMonths'],
            ],
        ];
    }

    #[DataProvider('validInputProvider')]
    public function testAcceptsValidInput(Closure $buildOverrides): void
    {
        $this->updateAreaOfSelection($this->buildInput($buildOverrides()))
            ->assertGraphQLErrorFree();
    }

    public static function validInputProvider(): array
    {
        return [
            'national scope with a permanent position' => [
                fn () => [],
            ],
            'department scope with a permanent position' => [
                fn () => ['areaOfSelectionScope' => AreaOfSelectionScope::DEPARTMENT->name],
            ],
            'custom scope with a custom area of selection' => [
                fn () => [
                    'areaOfSelectionScope' => AreaOfSelectionScope::CUSTOM->name,
                    'areaOfSelectionCriteria' => [AreaOfSelectionCriteria::ORGANIZATIONAL->name],
                    'customAreaOfSelection' => ['en' => 'Area en', 'fr' => 'Area fr'],
                    'includesSlidingArea' => true,
                ],
            ],
            'temporary position with an employment length' => [
                fn () => [
                    'positionDuration' => [PositionDuration::TEMPORARY->name],
                    'indeterminateType' => null,
                    'specificStaffingType' => [SpecificStaffingType::TERM_APPOINTMENT->name],
                    'employmentLengthYears' => 0,
                    'employmentLengthMonths' => 12,
                ],
            ],
        ];
    }
}
