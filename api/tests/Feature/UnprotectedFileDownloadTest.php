<?php

namespace Tests\Feature;

use App\Jobs\GenerateUserFile;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Nuwave\Lighthouse\Testing\MakesGraphQLRequests;
use Nuwave\Lighthouse\Testing\RefreshesSchemaCache;
use Tests\TestCase;
use Tests\UsesUnprotectedGraphqlEndpoint;

class UnprotectedFileDownloadTest extends TestCase
{
    use MakesGraphQLRequests;
    use RefreshDatabase;
    use RefreshesSchemaCache;
    use UsesUnprotectedGraphqlEndpoint;

    protected string $mutation = <<<'GRAPHQL'
        mutation DownloadUsersExcel {
            downloadUsersExcel(where: {})
        }
        GRAPHQL;

    protected User $adminUser;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);

        $this->adminUser = User::factory()
            ->asAdmin()
            ->create();
    }

    public function testDoesNotStartUsersExcelGeneration(): void
    {
        Queue::fake();

        $this->actingAs($this->adminUser, 'api')
            ->graphQL($this->mutation)
            ->assertGraphQLErrorFree()
            ->assertExactJson([
                'data' => [
                    'downloadUsersExcel' => false,
                ],
            ]);

        Queue::assertNotPushed(GenerateUserFile::class);
    }
}
