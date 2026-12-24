<?php

namespace Tests\Feature;

use App\Console\Commands\ArchiveClosedJobPosters;
use App\Console\Commands\RepairJobHtml;
use App\Enums\JobPosterArchiveType;
use App\Models\Community;
use App\Models\JobPosterArchive;
use App\Models\Pool;
use App\Models\User;
use App\Support\Sanitizer;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Nuwave\Lighthouse\Testing\MakesGraphQLRequests;
use Nuwave\Lighthouse\Testing\RefreshesSchemaCache;
use Tests\TestCase;
use Tests\UsesProtectedGraphqlEndpoint;

class JobPosterArchiveTest extends TestCase
{
    use MakesGraphQLRequests;
    use RefreshDatabase;
    use RefreshesSchemaCache;
    use UsesProtectedGraphqlEndpoint;

    protected User $user;

    protected Pool $pool;

    protected string $query = <<<'GRAPHQL'
        query JobPosterArchiveTest($id: UUID!, $type: JobPosterArchiveType) {
            pool(id: $id) {
                archives(type: $type) {
                    type
                    html { en fr }
                }
            }
        }
    GRAPHQL;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);

        $this->user = User::factory()->create();

        $this->pool = Pool::factory()->closed()->create([
            'your_impact' => ['en' => '<p>Impact</p>', 'fr' => '<p>Impact</p>'],
            'key_tasks' => ['en' => '<p>Tasks</p>', 'fr' => '<p>Tasks</p>'],
            'about_us' => [
                'en' => '<p>About<br><a href="https://example.com">link</a></p><ul><li>Item</li></ul><hr><dl><dt>Term</dt><dd>Details</dd></dl>',
                'fr' => '<p>About<br><a href="https://example.com">link</a></p><ul><li>Item</li></ul><hr><dl><dt>Term</dt><dd>Details</dd></dl>',
            ],
            'what_to_expect' => ['en' => '<p>Expect</p>', 'fr' => '<p>Expect</p>'],
            'what_to_expect_admission' => ['en' => '<p>Admission</p>', 'fr' => '<p>Admission</p>'],
            'special_note' => ['en' => '<p>Note</p><script>alert(1)</script>', 'fr' => '<p>Note</p><script>alert(1)</script>'],
        ]);
    }

    public function testRetrieveAllArchives()
    {
        $this->actingAs($this->user, 'api')
            ->graphQL($this->query, [
                'id' => $this->pool->id,
            ])
            ->assertJsonFragment(['type' => JobPosterArchiveType::PUBLISHED->name])
            ->assertJsonFragment(['type' => JobPosterArchiveType::CLOSED->name])
            ->assertJsonCount(2, 'data.pool.archives');
    }

    public function testCanFilterByType()
    {
        $this->actingAs($this->user, 'api')
            ->graphQL($this->query, [
                'id' => $this->pool->id,
                'type' => JobPosterArchiveType::PUBLISHED->name,
            ])
            ->assertJsonFragment(['type' => JobPosterArchiveType::PUBLISHED->name])
            ->assertJsonMissing(['type' => JobPosterArchiveType::CLOSED->name])
            ->assertJsonCount(1, 'data.pool.archives');

        $this->actingAs($this->user, 'api')
            ->graphQL($this->query, [
                'id' => $this->pool->id,
                'type' => JobPosterArchiveType::CLOSED->name,
            ])
            ->assertJsonMissing(['type' => JobPosterArchiveType::PUBLISHED->name])
            ->assertJsonFragment(['type' => JobPosterArchiveType::CLOSED->name])
            ->assertJsonCount(1, 'data.pool.archives');
    }

    public function testReturnsLatestArchiveFirst()
    {
        $this->travel(1)->days();
        $this->pool->update([
            'your_impact' => ['en' => 'A reopened impact', 'fr' => 'Une incidence rouverte'],
        ]);
        $this->pool
            ->load(JobPosterArchive::$generationEagerLoads)
            ->storeArchive(JobPosterArchiveType::CLOSED);

        $this->actingAs($this->user, 'api')
            ->graphQL($this->query, [
                'id' => $this->pool->id,
                'type' => JobPosterArchiveType::CLOSED->name,
            ])
            ->assertJson([
                'data' => [
                    'pool' => [
                        'archives' => [
                            ['html' => ['en' => $this->pool->toJobPosterHtml('en')]],
                        ],
                    ],
                ],
            ])
            ->assertJsonCount(2, 'data.pool.archives');
    }

    public function testRetrievesHtml()
    {
        $expected = [
            'en' => $this->pool->toJobPosterHtml('en'),
            'fr' => $this->pool->toJobPosterHtml('fr'),
        ];

        $this->actingAs($this->user, 'api')
            ->graphQL($this->query, [
                'id' => $this->pool->id,
            ])->assertJsonFragment([
                'type' => JobPosterArchiveType::CLOSED->name,
                'html' => $expected,
            ]);
    }

    public function testPublishStoresPublishedArchive()
    {
        $community = Community::factory()->create();

        $pool = Pool::factory()
            ->draft()
            ->for($community)
            ->withPoolSkills()
            ->withAssessmentSteps()
            ->create(['closing_date' => config('constants.far_future_datetime')]);

        $communityAdmin = User::factory()
            ->asCommunityAdmin($community->id)
            ->create(['sub' => 'community-admin@test.com']);

        $this->actingAs($communityAdmin, 'api')
            ->graphQL(<<<'GRAPHQL'
                mutation PublishPool($id: ID!) {
                    publishPool(id: $id) {
                        id
                    }
                }
            GRAPHQL,
                ['id' => $pool->id])
            ->assertJson([
                'data' => [
                    'publishPool' => ['id' => $pool->id],
                ],
            ]);

        $archive = $pool->jobPosterArchives()->sole();
        $published = Pool::with(JobPosterArchive::$generationEagerLoads)->find($pool->id);

        $this->assertEquals(JobPosterArchiveType::PUBLISHED->name, $archive->type);
        $this->assertEquals($published->toJobPosterHtml('en'), $archive->html['en']);
        $this->assertEquals($published->toJobPosterHtml('fr'), $archive->html['fr']);
    }

    public function testCloseStoresClosedArchive()
    {
        $community = Community::factory()->create();

        $pool = Pool::factory()
            ->published()
            ->for($community)
            ->create(['closing_date' => config('constants.far_future_datetime')]);

        $communityAdmin = User::factory()
            ->asCommunityAdmin($community->id)
            ->create(['sub' => 'community-admin@test.com']);

        $this->actingAs($communityAdmin, 'api')
            ->graphQL(<<<'GRAPHQL'
                mutation ClosePool($id: ID!, $reason: String!) {
                    closePool(id: $id, reason: $reason) {
                        id
                    }
                }
            GRAPHQL,
                ['id' => $pool->id, 'reason' => 'No longer required'])
            ->assertJson([
                'data' => [
                    'closePool' => ['id' => $pool->id],
                ],
            ]);

        $archive = $pool->jobPosterArchives()
            ->where('type', JobPosterArchiveType::CLOSED->name)
            ->sole();
        $closed = Pool::with(JobPosterArchive::$generationEagerLoads)->find($pool->id);

        $this->assertEquals($closed->toJobPosterHtml('en'), $archive->html['en']);
        $this->assertEquals($closed->toJobPosterHtml('fr'), $archive->html['fr']);

        Artisan::call(ArchiveClosedJobPosters::class);

        $this->assertEquals($archive->id, $pool->jobPosterArchives()
            ->where('type', JobPosterArchiveType::CLOSED->name)
            ->sole()
            ->id);
    }

    public function testRichTextFieldsRenderAsHtml()
    {
        $html = $this->pool->jobPosterArchives()
            ->where('type', JobPosterArchiveType::CLOSED->name)
            ->sole()
            ->html['en'];

        $this->assertStringNotContainsString('&lt;p&gt;', $html);
        $this->assertStringContainsString('<p>Impact</p>', $html);
        $this->assertStringContainsString('<p>Tasks</p>', $html);
        $this->assertStringContainsString('<a href="https://example.com">link</a>', $html);
        $this->assertStringContainsString('<ul><li>Item</li></ul>', $html);
        $this->assertStringContainsString('<dl><dt>Term</dt><dd>Details</dd></dl>', $html);
        $this->assertStringContainsString('<br', $html);
        $this->assertStringContainsString('<hr', $html);
        $this->assertStringContainsString('<p>Expect</p>', $html);
        $this->assertStringContainsString('<p>Admission</p>', $html);
        if (! config('feature.job_poster_policy_compliance')) {
            $this->assertStringContainsString('<p>Note</p>', $html);
        }
        $this->assertStringNotContainsString('<script>', $html);
        $this->assertStringNotContainsString('alert(1)', $html);
    }

    public function testCommandIsScheduledDailyAtFour()
    {
        $events = collect(app(Schedule::class)->events())
            ->filter(fn ($event) => str_contains($event->command ?? '', 'app:archive-closed-job-posters'));

        $this->assertEquals(1, $events->count());
        $this->assertEquals('30 3 * * *', $events->first()->expression);
        $this->assertEquals('America/Toronto', (string) $events->first()->timezone);
    }

    public function testCommandStoresArchiveForClosedPool()
    {
        $pool = Pool::factory()->published()->create();
        $pool->update(['closing_date' => now()->subDay()]);

        Artisan::call(ArchiveClosedJobPosters::class);

        $archive = $pool->jobPosterArchives()
            ->where('type', JobPosterArchiveType::CLOSED->name)
            ->sole();

        $this->assertEquals($pool->toJobPosterHtml('en'), $archive->html['en']);
        $this->assertEquals($pool->toJobPosterHtml('fr'), $archive->html['fr']);
    }

    public function testCommandDoesNotStoreSecondArchiveForClosedPool()
    {
        $existingId = $this->pool->jobPosterArchives()
            ->where('type', JobPosterArchiveType::CLOSED->name)
            ->sole()
            ->id;

        Artisan::call(ArchiveClosedJobPosters::class);

        $this->assertEquals($existingId, $this->pool->jobPosterArchives()
            ->where('type', JobPosterArchiveType::CLOSED->name)
            ->sole()
            ->id);
    }

    public function testCommandStoresNewArchiveWhenReopenedPoolClosesAgain()
    {
        $firstHtml = $this->pool->jobPosterArchives()
            ->where('type', JobPosterArchiveType::CLOSED->name)
            ->sole()
            ->html['en'];

        $this->travel(1)->days();
        $this->pool->update([
            'closing_date' => now()->addDay(),
            'your_impact' => ['en' => 'A reopened impact', 'fr' => 'Une incidence rouverte'],
        ]);

        $this->travel(3)->days();
        Artisan::call(ArchiveClosedJobPosters::class);

        $archives = $this->pool->jobPosterArchives()
            ->where('type', JobPosterArchiveType::CLOSED->name)
            ->get();
        $reopened = Pool::with(JobPosterArchive::$generationEagerLoads)->find($this->pool->id);

        $this->assertCount(2, $archives);
        $this->assertEquals($reopened->toJobPosterHtml('en'), $archives->first()->html['en']);
        $this->assertEquals($firstHtml, $archives->last()->html['en']);
        $this->assertStringContainsString('A reopened impact', $archives->first()->html['en']);
        $this->assertStringNotContainsString('A reopened impact', $archives->last()->html['en']);
    }

    public function testCommandDoesNotStoreArchiveForOpenPool()
    {
        $pool = Pool::factory()->published()->create();

        Artisan::call(ArchiveClosedJobPosters::class);

        $this->assertEquals(0, $pool->jobPosterArchives()
            ->where('type', JobPosterArchiveType::CLOSED->name)
            ->count());
    }

    public function testCommandDoesNotStoreArchiveForDraftPool()
    {
        $pool = Pool::factory()->draft()->withPoolSkills()->create();

        Artisan::call(ArchiveClosedJobPosters::class);

        $this->assertEquals(0, $pool->jobPosterArchives()->count());
    }

    public function testRepairCommandRestoresRichTextStoredBeforeTheFix()
    {
        $archive = $this->pool->jobPosterArchives()
            ->where('type', JobPosterArchiveType::CLOSED->name)
            ->sole();
        $expected = json_decode($archive->getRawOriginal('html'), true);

        $archive->update(['html' => $this->escapeRichText($expected)]);
        $archive->refresh();

        $this->assertStringContainsString('&lt;p&gt;Impact&lt;/p&gt;', $archive->html['en']);
        $this->assertStringContainsString('&lt;p&gt;Impact&lt;/p&gt;', $archive->html['fr']);

        Artisan::call(RepairJobHtml::class);

        $this->assertEquals($expected, json_decode($archive->fresh()->getRawOriginal('html'), true));
    }

    public function testRepairCommandLeavesArchivesStoredAfterTheFixUnchanged()
    {
        $before = JobPosterArchive::all()
            ->mapWithKeys(fn ($archive) => [$archive->id => $archive->getRawOriginal('html')])
            ->all();

        Artisan::call(RepairJobHtml::class);

        $after = JobPosterArchive::all()
            ->mapWithKeys(fn ($archive) => [$archive->id => $archive->getRawOriginal('html')])
            ->all();

        $this->assertEquals($before, $after);
        $this->assertStringContainsString('0 archives have escaped tags', Artisan::output());
    }

    public function testRepairCommandPreservesEscapedCharactersInText()
    {
        $pool = Pool::factory()->closed()->create([
            'your_impact' => ['en' => '<p>5 &lt; 10 &amp; counting</p>', 'fr' => '<p>5 &lt; 10 &amp; counting</p>'],
        ]);
        $archive = $pool->jobPosterArchives()
            ->where('type', JobPosterArchiveType::CLOSED->name)
            ->sole();
        $before = $archive->getRawOriginal('html');

        $this->assertStringContainsString('5 &lt; 10 &amp; counting', $archive->html['en']);

        Artisan::call(RepairJobHtml::class);

        $this->assertEquals($before, $archive->fresh()->getRawOriginal('html'));
    }

    public function testRepairCommandDryRunReportsWithoutWriting()
    {
        $archive = $this->pool->jobPosterArchives()
            ->where('type', JobPosterArchiveType::CLOSED->name)
            ->sole();
        $broken = $this->escapeRichText(json_decode($archive->getRawOriginal('html'), true));

        $archive->update(['html' => $broken]);

        Artisan::call(RepairJobHtml::class, ['--dry-run' => true]);
        $output = Artisan::output();

        $this->assertStringContainsString($archive->id, $output);
        $this->assertStringContainsString('1 archives have escaped tags', $output);
        $this->assertEquals($broken, json_decode($archive->fresh()->getRawOriginal('html'), true));
    }

    public function testRepairCommandUpdatesEveryAffectedArchive()
    {
        JobPosterArchive::all()->each(fn ($archive) => $archive->update([
            'html' => $this->escapeRichText(json_decode($archive->getRawOriginal('html'), true)),
        ]));

        Artisan::call(RepairJobHtml::class);

        $this->assertStringContainsString('2 archives have escaped tags', Artisan::output());

        foreach (JobPosterArchive::all() as $archive) {
            $this->assertStringNotContainsString('&lt;p&gt;', $archive->html['en']);
            $this->assertStringContainsString('<p>Impact</p>', $archive->html['en']);
        }
    }

    protected function escapeRichText(array $html): array
    {
        $fields = ['your_impact', 'key_tasks', 'about_us', 'what_to_expect', 'what_to_expect_admission'];

        foreach ($html as $locale => $localeHtml) {
            foreach ($fields as $field) {
                $value = json_decode($this->pool->getRawOriginal($field), true)[$locale];
                $localeHtml = str_replace(Sanitizer::html($value), e($value), $localeHtml);
            }

            $html[$locale] = $localeHtml;
        }

        return $html;
    }
}
