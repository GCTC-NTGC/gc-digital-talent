<?php

namespace Tests\Feature;

use App\Jobs\GenerateUserFile;
use App\Models\Classification;
use App\Models\Community;
use App\Models\JobPosterTemplate;
use App\Models\Pool;
use App\Models\PoolCandidate;
use App\Models\User;
use App\Models\WorkStream;
use App\Support\FilePath;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Nuwave\Lighthouse\Testing\MakesGraphQLRequests;
use Nuwave\Lighthouse\Testing\RefreshesSchemaCache;
use Tests\TestCase;

class UnprotectedFileDownloadTest extends TestCase
{
    use MakesGraphQLRequests;
    use RefreshDatabase;
    use RefreshesSchemaCache;

    protected string $usersExcelMutation = <<<'GRAPHQL'
        mutation DownloadUsersExcel {
            downloadUsersExcel(where: {})
        }
        GRAPHQL;

    protected string $poolCandidatesExcelMutation = <<<'GRAPHQL'
        mutation DownloadPoolCandidatesExcel($ids: [UUID!]!) {
            downloadPoolCandidatesExcel(ids: $ids)
        }
        GRAPHQL;

    protected string $applicationsZipMutation = <<<'GRAPHQL'
        mutation DownloadApplicationsZip($ids: [UUID!]!) {
            downloadApplicationsZip(ids: $ids)
        }
        GRAPHQL;

    protected string $usersZipMutation = <<<'GRAPHQL'
        mutation DownloadUsersZip($ids: [UUID!]!, $anonymous: Boolean!) {
            downloadUsersZip(ids: $ids, anonymous: $anonymous)
        }
        GRAPHQL;

    protected string $userDocMutation = <<<'GRAPHQL'
        mutation DownloadUserDoc($id: UUID!, $anonymous: Boolean!) {
            downloadUserDoc(id: $id, anonymous: $anonymous)
        }
        GRAPHQL;

    protected string $jobPosterTemplateDocMutation = <<<'GRAPHQL'
        mutation DownloadJobPosterTemplateDoc($id: UUID!) {
            downloadJobPosterTemplateDoc(id: $id)
        }
        GRAPHQL;

    protected User $adminUser;

    protected User $applicantUser;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);

        $this->adminUser = User::factory()
            ->asAdmin()
            ->create();

        $this->applicantUser = User::factory()->create();
    }

    protected function useProtectedEndpoint(): void
    {
        Config::set('lighthouse.route.name', 'graphql-protected');
    }

    protected function useUnprotectedEndpoint(): void
    {
        Config::set('lighthouse.route.name', 'graphql');
    }

    public function testStartsUsersExcelGenerationOnProtectedRequest(): void
    {
        Queue::fake();
        $this->useProtectedEndpoint();

        $this->actingAs($this->adminUser, 'api')
            ->graphQL($this->usersExcelMutation)
            ->assertGraphQLErrorFree()
            ->assertExactJson([
                'data' => [
                    'downloadUsersExcel' => true,
                ],
            ]);

        Queue::assertPushed(GenerateUserFile::class);
    }

    public function testDoesNotStartUsersExcelGenerationOnUnprotectedRequest(): void
    {
        Queue::fake();
        $this->useUnprotectedEndpoint();

        $this->actingAs($this->adminUser, 'api')
            ->graphQL($this->usersExcelMutation)
            ->assertGraphQLErrorFree()
            ->assertExactJson([
                'data' => [
                    'downloadUsersExcel' => false,
                ],
            ]);

        Queue::assertNotPushed(GenerateUserFile::class);
    }

    public function testStartsPoolCandidatesExcelGenerationOnProtectedRequest(): void
    {
        Queue::fake();
        $this->useProtectedEndpoint();
        $candidate = $this->createCandidate();

        $this->actingAs($this->adminUser, 'api')
            ->graphQL($this->poolCandidatesExcelMutation, ['ids' => [$candidate->id]])
            ->assertGraphQLErrorFree()
            ->assertExactJson([
                'data' => [
                    'downloadPoolCandidatesExcel' => true,
                ],
            ]);

        Queue::assertPushed(GenerateUserFile::class);
    }

    public function testDoesNotStartPoolCandidatesExcelGenerationOnUnprotectedRequest(): void
    {
        Queue::fake();
        $this->useUnprotectedEndpoint();
        $candidate = $this->createCandidate();

        $this->actingAs($this->adminUser, 'api')
            ->graphQL($this->poolCandidatesExcelMutation, ['ids' => [$candidate->id]])
            ->assertGraphQLErrorFree()
            ->assertExactJson([
                'data' => [
                    'downloadPoolCandidatesExcel' => false,
                ],
            ]);

        Queue::assertNotPushed(GenerateUserFile::class);
    }

    public function testDoesNotStartApplicationsZipGenerationOnUnprotectedRequest(): void
    {
        Queue::fake();
        $this->useUnprotectedEndpoint();
        $candidate = $this->createCandidate();

        $this->actingAs($this->adminUser, 'api')
            ->graphQL($this->applicationsZipMutation, ['ids' => [$candidate->id]])
            ->assertGraphQLErrorFree()
            ->assertExactJson([
                'data' => [
                    'downloadApplicationsZip' => false,
                ],
            ]);

        Queue::assertNotPushed(GenerateUserFile::class);
    }

    public function testDoesNotStartUsersZipGenerationOnUnprotectedRequest(): void
    {
        Queue::fake();
        $this->useUnprotectedEndpoint();

        $this->actingAs($this->adminUser, 'api')
            ->graphQL($this->usersZipMutation, ['ids' => [$this->applicantUser->id], 'anonymous' => true])
            ->assertGraphQLErrorFree()
            ->assertExactJson([
                'data' => [
                    'downloadUsersZip' => false,
                ],
            ]);

        Queue::assertNotPushed(GenerateUserFile::class);
    }

    public function testGeneratesUserDocOnProtectedRequest(): void
    {
        $this->useProtectedEndpoint();

        $fileName = $this->actingAs($this->adminUser, 'api')
            ->graphQL($this->userDocMutation, ['id' => $this->applicantUser->id, 'anonymous' => true])
            ->assertGraphQLErrorFree()
            ->json('data.downloadUserDoc');

        $this->assertIsString($fileName);
        Storage::disk(FilePath::GUARDED_DISK)
            ->assertExists($this->adminUser->id.DIRECTORY_SEPARATOR.$fileName);
    }

    public function testDoesNotGenerateUserDocOnUnprotectedRequest(): void
    {
        $this->useUnprotectedEndpoint();

        $this->actingAs($this->adminUser, 'api')
            ->graphQL($this->userDocMutation, ['id' => $this->applicantUser->id, 'anonymous' => true])
            ->assertGraphQLErrorMessage('This action is unauthorized.');
    }

    public function testGeneratesJobPosterTemplateDocOnUnprotectedRequest(): void
    {
        $this->useUnprotectedEndpoint();
        $template = $this->createJobPosterTemplate();

        $fileName = $this->actingAs($this->adminUser, 'api')
            ->graphQL($this->jobPosterTemplateDocMutation, ['id' => $template->id])
            ->assertGraphQLErrorFree()
            ->json('data.downloadJobPosterTemplateDoc');

        $this->assertIsString($fileName);
        Storage::disk(FilePath::PUBLIC_DISK)->assertExists($fileName);
    }

    public function testGeneratesJobPosterTemplateDocOnProtectedRequest(): void
    {
        $this->useProtectedEndpoint();
        $template = $this->createJobPosterTemplate();

        $fileName = $this->actingAs($this->adminUser, 'api')
            ->graphQL($this->jobPosterTemplateDocMutation, ['id' => $template->id])
            ->assertGraphQLErrorFree()
            ->json('data.downloadJobPosterTemplateDoc');

        $this->assertIsString($fileName);
        Storage::disk(FilePath::PUBLIC_DISK)->assertExists($fileName);
    }

    protected function createCandidate(): PoolCandidate
    {
        $community = Community::factory()->create();
        $pool = Pool::factory()->published()->for($community)->create();

        return PoolCandidate::factory()->for($pool)->create();
    }

    protected function createJobPosterTemplate(): JobPosterTemplate
    {
        Classification::factory()->create();
        WorkStream::factory()->create();

        return JobPosterTemplate::factory()->withSkills()->create();
    }
}
