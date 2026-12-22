<?php

namespace Tests\Feature;

use App\Enums\DepartmentSize;
use App\Models\Community;
use App\Models\Department;
use App\Models\Pool;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\WithFaker;
use Nuwave\Lighthouse\Testing\MakesGraphQLRequests;
use Nuwave\Lighthouse\Testing\RefreshesSchemaCache;
use Tests\TestCase;
use Tests\UsesProtectedGraphqlEndpoint;

use function PHPUnit\Framework\assertNotNull;
use function PHPUnit\Framework\assertNull;
use function PHPUnit\Framework\assertSame;

class DepartmentTest extends TestCase
{
    use MakesGraphQLRequests;
    use RefreshDatabase;
    use RefreshesSchemaCache;
    use UsesProtectedGraphqlEndpoint;
    use WithFaker;

    protected $baseUser;

    protected $adminUser;

    protected $processOperatorUser;

    protected $communityRecruiterUser;

    protected $communityAdminUser;

    protected $community;

    protected $teamPool;

    protected $department;

    protected $toBeDeleted;

    protected function setUp(): void
    {
        parent::setUp();

        $this->setUpFaker();
        $this->seed(RolePermissionSeeder::class);

        $this->community = Community::factory()->create();
        $this->teamPool = Pool::factory()->create([
            'community_id' => $this->community->id,
        ]);

        $this->baseUser = User::create([
            'email' => 'base-user@test.com',
            'sub' => 'base-user@test.com',
        ]);
        $this->baseUser->syncRoles([
            'base_user',
        ]);

        $this->adminUser = User::factory()
            ->asAdmin()
            ->create([
                'email' => 'admin-user@test.com',
                'sub' => 'admin-user@test.com',
            ]);

        $this->processOperatorUser = User::factory()
            ->asProcessOperator($this->teamPool->id)
            ->create([
                'email' => 'process-operator-user@test.com',
            ]);

        $this->communityRecruiterUser = User::factory()
            ->asCommunityRecruiter($this->community->id)
            ->create([
                'email' => 'community-recruiter-user@test.com',
            ]);

        $this->communityAdminUser = User::factory()
            ->asCommunityAdmin($this->community->id)
            ->create([
                'email' => 'community-admin-user@test.com',
            ]);

        $this->department = Department::factory()->create();
        $this->toBeDeleted = Department::factory()->create();
    }

    /**
     * Test base user can view any
     *
     * @return void
     */
    public function testViewAnyDepartment()
    {
        $this->actingAs($this->baseUser, 'api')
            ->graphQL('query { departments { id } }')
            ->assertJsonFragment(['id' => $this->department->id]);
    }

    /**
     * Test base user can view any
     *
     * @return void
     */
    public function testViewDepartment()
    {

        $variables = ['id' => $this->department->id];

        $query =
            /** @lang GraphQL */
            '
            query Get($id: UUID!) {
                department(id: $id) {
                    id
                }
            }
        ';

        $this->actingAs($this->baseUser, 'api')
            ->graphQL($query, $variables)
            ->assertJsonFragment($variables);
    }

    /**
     * Only Platform Admin can update
     *
     * @return void
     */
    public function testUpdateDepartment()
    {

        $variables = [
            'id' => $this->department->id,
            'department' => [
                'name' => [
                    'en' => 'New Name (EN)',
                    'fr' => 'New Name (FR)',
                ],
            ],
        ];

        $mutation =
            /** @lang GraphQL */
            '
            mutation UpdateDepartment($id: ID!, $department: UpdateDepartmentInput!) {
                updateDepartment(id: $id, department: $department) {
                    id
                    name {
                        en
                        fr
                    }
                }
            }
        ';

        $this->actingAs($this->baseUser, 'api')
            ->graphQL($mutation, $variables)
            ->assertGraphQLErrorMessage('This action is unauthorized.');
        $this->actingAs($this->processOperatorUser, 'api')
            ->graphQL($mutation, $variables)
            ->assertGraphQLErrorMessage('This action is unauthorized.');
        $this->actingAs($this->communityRecruiterUser, 'api')
            ->graphQL($mutation, $variables)
            ->assertGraphQLErrorMessage('This action is unauthorized.');
        $this->actingAs($this->communityAdminUser, 'api')
            ->graphQL($mutation, $variables)
            ->assertGraphQLErrorMessage('This action is unauthorized.');

        // succeeds
        $this->actingAs($this->adminUser, 'api')
            ->graphQL($mutation, $variables)
            ->assertJsonFragment(['id' => $this->department->id, 'name' => $variables['department']['name']]);
    }

    /**
     * Only Platform Admin can create
     *
     * @return void
     */
    public function testCreateDepartment()
    {
        $variables = [
            'department' => [
                'departmentNumber' => 1,
                'orgIdentifier' => 2,
                'name' => [
                    'en' => 'New Name (EN)',
                    'fr' => 'New Name (FR)',
                ],
                'areaOfSelection' => [
                    'en' => 'Area of selection (EN)',
                    'fr' => 'Area of selection (FR)',
                ],
                'size' => DepartmentSize::MEDIUM->name,
                'isCorePublicAdministration' => true,
                'isCentralAgency' => true,
                'isRegulatory' => true,
                'isScience' => true,
            ],
        ];

        $mutation =
        <<<'GRAPHQL'
            mutation Create($department: CreateDepartmentInput!) {
                createDepartment(department: $department) {
                    id
                    departmentNumber
                    orgIdentifier
                    name {
                        en
                        fr
                    }
                    areaOfSelection {
                        en
                        fr
                    }
                    isScience
                    size {
                        value
                    }
                }
            }
        GRAPHQL;

        $this->actingAs($this->baseUser, 'api')
            ->graphQL($mutation, $variables)
            ->assertGraphQLErrorMessage('This action is unauthorized.');
        $this->actingAs($this->processOperatorUser, 'api')
            ->graphQL($mutation, $variables)
            ->assertGraphQLErrorMessage('This action is unauthorized.');
        $this->actingAs($this->communityRecruiterUser, 'api')
            ->graphQL($mutation, $variables)
            ->assertGraphQLErrorMessage('This action is unauthorized.');
        $this->actingAs($this->communityAdminUser, 'api')
            ->graphQL($mutation, $variables)
            ->assertGraphQLErrorMessage('This action is unauthorized.');

        // succeeds
        $this->actingAs($this->adminUser, 'api')
            ->graphQL($mutation, $variables)
            ->assertJsonFragment([
                'name' => $variables['department']['name'],
                'areaOfSelection' => $variables['department']['areaOfSelection'],
                'departmentNumber' => $variables['department']['departmentNumber'],
                'orgIdentifier' => $variables['department']['orgIdentifier'],
                'isScience' => $variables['department']['isScience'],
                'size' => ['value' => $variables['department']['size']],
            ]);
    }

    /**
     * Only Platform Admin can delete
     *
     * @return void
     */
    public function testDeleteDepartment()
    {
        $variables = ['id' => $this->toBeDeleted->id];

        $mutation =
            /** @lang GraphQL */
            '
            mutation Delete($id: ID!) {
                deleteDepartment(id: $id) {
                    id
                }
            }
        ';

        $this->actingAs($this->baseUser, 'api')
            ->graphQL($mutation, $variables)
            ->assertGraphQLErrorMessage('This action is unauthorized.');
        $this->actingAs($this->processOperatorUser, 'api')
            ->graphQL($mutation, $variables)
            ->assertGraphQLErrorMessage('This action is unauthorized.');
        $this->actingAs($this->communityRecruiterUser, 'api')
            ->graphQL($mutation, $variables)
            ->assertGraphQLErrorMessage('This action is unauthorized.');
        $this->actingAs($this->communityAdminUser, 'api')
            ->graphQL($mutation, $variables)
            ->assertGraphQLErrorMessage('This action is unauthorized.');

        // succeeds
        $this->actingAs($this->adminUser, 'api')
            ->graphQL($mutation, $variables)
            ->assertJsonFragment(['id' => $this->toBeDeleted->id]);
    }

    public function testCanViewPools()
    {
        // a draft pool shouldn't be visible to a regular user
        $draftPool = Pool::factory()
            ->draft()
            ->for($this->department)
            ->create();

        // a published pool should be visible to a regular user
        $publishedPool = Pool::factory()
            ->published()
            ->for($this->department)
            ->create();

        $response = $this->actingAs($this->baseUser, 'api')
            ->graphQL(
                /** @lang GraphQL */ '
                query Get($id: UUID!) {
                    department(id: $id) {
                        pools {
                            id
                        }
                    }
                } ', ['id' => $this->department->id]
            );

        $response->assertJsonFragment([
            'pools' => [
                ['id' => $publishedPool->id],
            ],
        ]);

    }

    // Exercise archiving a department and then reversing it
    public function testArchivingAndUnArchiving()
    {
        $testDepartment = Department::factory()->create(['archived_at' => null]);
        $originalName = $testDepartment->name;

        $archiveMutation =
            /** @lang GraphQL */
            '
            mutation ArchiveDepartment($id: ID!) {
                archiveDepartment(id: $id) {
                    id
                }
            }
        ';
        $unarchiveMutation =
            /** @lang GraphQL */
            '
            mutation UnarchiveDepartment($id: ID!) {
                unarchiveDepartment(id: $id) {
                    id
                }
            }
        ';

        $this->actingAs($this->adminUser, 'api')
            ->graphQL($archiveMutation, ['id' => $testDepartment->id])
            ->assertJsonFragment(['id' => $testDepartment->id]);

        // department archived with non-null date
        $testDepartment->refresh();
        assertNotNull($testDepartment->archived_at);
        // name updated, English and French
        assertSame(
            $testDepartment->name['en'],
            $originalName['en'].' (archived)',
        );
        assertSame(
            $testDepartment->name['fr'],
            $originalName['fr'].' (archivé)',
        );

        $this->actingAs($this->adminUser, 'api')
            ->graphQL($unarchiveMutation, ['id' => $testDepartment->id])
            ->assertJsonFragment(['id' => $testDepartment->id]);

        // department un-archived with date nulled out
        $testDepartment->refresh();
        assertNull($testDepartment->archived_at);
        // name matches original, English and French
        assertSame(
            $testDepartment->name['en'],
            $originalName['en'],
        );
        assertSame(
            $testDepartment->name['fr'],
            $originalName['fr'],
        );
    }

    // Test querying departments and fetching archived
    public function testQueryingArchivedDepartments()
    {
        Department::truncate();
        $archivedDepartment = Department::factory()->create(['archived_at' => config('constants.far_past_datetime')]);
        $activeDepartment = Department::factory()->create(['archived_at' => null]);

        $query =
            /** @lang GraphQL */
            '
            query departments($whereArchived: Boolean) {
                departments(whereArchived: $whereArchived) {
                    id
                }
            }
        ';

        // no argument causes it to default to filtering out archived, fetches active one
        // this is due to default assigning to false
        // default or main behavior
        $baseResponse = $this->actingAs($this->baseUser, 'api')
            ->graphQL($query, [])
            ->assertJsonFragment(['id' => $activeDepartment->id]);
        assertSame(1, count($baseResponse->json('data.departments')));

        // explicitly passing in false works the same
        $trueResponse = $this->actingAs($this->baseUser, 'api')
            ->graphQL($query, ['whereArchived' => false])
            ->assertJsonFragment(['id' => $activeDepartment->id]);
        assertSame(1, count($trueResponse->json('data.departments')));

        // null value for variable fetches all, this is from how the base directive works
        // special case for when you want to fetch all departments including archived
        $nullResponse = $this->actingAs($this->baseUser, 'api')
            ->graphQL($query, ['whereArchived' => null])
            ->assertJsonFragment(['id' => $activeDepartment->id])
            ->assertJsonFragment(['id' => $archivedDepartment->id]);
        assertSame(2, count($nullResponse->json('data.departments')));

        // set to true fetches only archived
        // no use case for the time being
        $falseResponse = $this->actingAs($this->baseUser, 'api')
            ->graphQL($query, ['whereArchived' => true])
            ->assertJsonFragment(['id' => $archivedDepartment->id]);
        assertSame(1, count($falseResponse->json('data.departments')));
    }
}
