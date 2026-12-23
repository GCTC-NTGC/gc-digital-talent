<?php

namespace Tests\Feature;

use App\Enums\AreaOfSelectionScope;
use App\Enums\IndeterminateType;
use App\Enums\PoolStatus;
use App\Enums\PositionDuration;
use App\Enums\ProcessIntent;
use App\Enums\SelectionScope;
use App\Models\Community;
use App\Models\Pool;
use App\Models\Skill;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Nuwave\Lighthouse\Testing\MakesGraphQLRequests;
use Nuwave\Lighthouse\Testing\RefreshesSchemaCache;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;
use Tests\UsesProtectedGraphqlEndpoint;

class PoolPublishTest extends TestCase
{
    use MakesGraphQLRequests;
    use RefreshDatabase;
    use RefreshesSchemaCache;
    use UsesProtectedGraphqlEndpoint;

    protected string $mutation = <<<'GRAPHQL'
        mutation PublishPool($id: ID!) {
            publishPool(id: $id) {
                id
                status { value }
            }
        }
        GRAPHQL;

    protected User $communityAdmin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);

        Skill::factory()->create();

        $this->communityAdmin = User::factory()
            ->asCommunityAdmin(Community::factory()->create()->id)
            ->create();
    }

    private function buildPool(array $overrides = []): Pool
    {
        return Pool::factory()
            ->draft()
            ->withPoolSkills(2, 2)
            ->withAssessmentSteps(2)
            ->create(array_merge([
                'closing_date' => config('constants.far_future_date'),
                'process_intent' => ProcessIntent::POOL_CANDIDATES->name,
                'is_remote' => true,
                'office_presence' => [],
                'selection_scope' => SelectionScope::EXTERNAL->name,
                'area_of_selection_scope' => AreaOfSelectionScope::NATIONAL->name,
                'area_of_selection_exclusion_reason' => null,
                'area_of_selection_criteria' => null,
                'custom_area_of_selection' => null,
                'position_duration' => [PositionDuration::PERMANENT->name],
                'indeterminate_staffing_type' => [IndeterminateType::APPOINTMENT->name],
                'specific_staffing_type' => null,
                'employment_length_years' => null,
                'employment_length_months' => null,
            ], $overrides));
    }

    private function publishPool(Pool $pool): TestResponse
    {
        return $this->actingAs($this->communityAdmin, 'api')
            ->graphQL($this->mutation, ['id' => $pool->id]);
    }

    #[DataProvider('incompletePoolProvider')]
    public function testRejectsIncompletePool(array $overrides, string $expectedError): void
    {
        config(['feature.job_poster_policy_compliance' => true]);

        $pool = $this->buildPool($overrides);

        $this->publishPool($pool)->assertGraphQLErrorMessage($expectedError);
    }

    public static function incompletePoolProvider(): array
    {
        return [
            'selection scope missing' => [
                ['selection_scope' => null],
                'selection scope required',
            ],
            'area of selection scope missing' => [
                ['area_of_selection_scope' => null],
                'area of selection scope required',
            ],
            'position duration missing' => [
                ['position_duration' => []],
                'position duration required',
            ],
        ];
    }

    #[DataProvider('deprecatedRequirementsProvider')]
    public function testAcceptsPoolUnderDeprecatedRequirements(array $overrides): void
    {
        config(['feature.job_poster_policy_compliance' => false]);

        $pool = $this->buildPool($overrides);

        $this->publishPool($pool)->assertExactJson([
            'data' => [
                'publishPool' => [
                    'id' => $pool->id,
                    'status' => ['value' => PoolStatus::PUBLISHED->name],
                ],
            ],
        ]);
    }

    public static function deprecatedRequirementsProvider(): array
    {
        return [
            'selection scope missing' => [['selection_scope' => null]],
            'area of selection scope missing' => [['area_of_selection_scope' => null]],
            'position duration missing' => [['position_duration' => []]],
        ];
    }

    public function testAcceptsCompletePool(): void
    {
        config(['feature.job_poster_policy_compliance' => true]);

        $pool = $this->buildPool();

        $this->publishPool($pool)->assertExactJson([
            'data' => [
                'publishPool' => [
                    'id' => $pool->id,
                    'status' => ['value' => PoolStatus::PUBLISHED->name],
                ],
            ],
        ]);
    }
}
