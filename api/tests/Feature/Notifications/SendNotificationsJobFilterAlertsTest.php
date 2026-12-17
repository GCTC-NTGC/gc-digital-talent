<?php

namespace Tests\Feature\Notifications;

use App\Enums\LanguageAbility;
use App\Enums\NotificationFamily;
use App\Enums\PoolAreaOfSelection;
use App\Enums\PoolLanguage;
use App\Enums\SalaryRange;
use App\Models\Classification;
use App\Models\Community;
use App\Models\Department;
use App\Models\JobAlert;
use App\Models\Pool;
use App\Models\User;
use App\Notifications\JobFilterAlert;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Console\Command;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

use function PHPUnit\Framework\assertEquals;

class SendNotificationsJobFilterAlertsTest extends TestCase
{
    use RefreshDatabase;

    private Classification $classification;

    protected function setUp(): void
    {
        parent::setUp();

        Notification::fake();
        Config::set('feature.job_alerts_2', true);

        $this->seed(RolePermissionSeeder::class);
        Community::factory()->create();
        $this->classification = Classification::factory()->create();

        // the command runs at 01:00 in Vancouver, which is 08:00 UTC (Vancouver stays on permanent DST after March 8, 2026),
        // so it sends pools published between 2026-12-09 07:00 and 2026-12-10 07:00 UTC
        Carbon::setTestNow('2026-12-10 08:00:00');
    }

    private function publishedPool(string $publishedAtUtc, array $attributes = []): Pool
    {
        return Pool::factory()
            ->published()
            ->create([
                'published_at' => $publishedAtUtc,
                'closing_date' => '2027-12-31 06:59:59',
                'classification_id' => $this->classification->id,
                ...$attributes,
            ]);
    }

    private function subscribedUser(array $attributes = []): User
    {
        return User::factory()
            ->create([
                'enabled_email_notifications' => [NotificationFamily::JOB_ALERT->name],
                ...$attributes,
            ]);
    }

    // an alert whose filter matches only on the fields given
    private function alertFor(
        User $user,
        ?Classification $classification = null,
        ?string $keyword = null,
        ?Department $department = null,
        ?string $eligibility = null,
        ?string $language = null,
        ?string $salaryRange = null,
        bool $paused = false,
    ): JobAlert {
        $jobAlert = JobAlert::factory()->for($user)->create(['is_paused' => $paused]);

        // the factory gives the filter random eligibility and languages, which would exclude pools at random
        $jobAlert->jobAlertFilter->forceFill([
            'keyword_search' => $keyword ? [$keyword] : null,
            'eligibility' => $eligibility ? [$eligibility] : null,
            'languages' => $language ? [$language] : null,
            'salary_range' => $salaryRange,
        ])->save();
        if ($classification) {
            $jobAlert->jobAlertFilter->classifications()->sync([$classification->id]);
        }
        if ($department) {
            $jobAlert->jobAlertFilter->departments()->sync([$department->id]);
        }

        return $jobAlert;
    }

    // asserts the user got exactly one notification, listing exactly these pools
    private function assertSentPools(User $user, array $pools): void
    {
        $expectedIds = collect($pools)->pluck('id')->sort()->values()->all();

        Notification::assertSentToTimes($user, JobFilterAlert::class, 1);
        Notification::assertSentTo($user, JobFilterAlert::class,
            fn (JobFilterAlert $notification) => collect($notification->pools)->pluck('poolId')->sort()->values()->all() === $expectedIds
        );
    }

    // will run successfully if there's nothing to do
    public function testCanRunWithNoPools(): void
    {
        $this->alertFor($this->subscribedUser(), $this->classification);

        $exitCode = Artisan::call('send-notifications:job-filter-alerts');

        assertEquals(Command::SUCCESS, $exitCode);
        Notification::assertNothingSent();
    }

    // does nothing while the job alerts 2 flag is off
    public function testSendsNothingWhenFlagOff(): void
    {
        Config::set('feature.job_alerts_2', false);
        $this->publishedPool('2026-12-09 12:00:00');
        $this->alertFor($this->subscribedUser(), $this->classification);

        $exitCode = Artisan::call('send-notifications:job-filter-alerts');

        assertEquals(Command::SUCCESS, $exitCode);
        Notification::assertNothingSent();
    }

    // sends pools published during the previous day in Pacific time, and no others
    public function testSendsPoolsPublishedYesterdayInPacificTime(): void
    {
        $firstSecond = $this->publishedPool('2026-12-09 07:00:00'); // 00:00:00 Pacific
        $lastSecond = $this->publishedPool('2026-12-10 06:59:59'); // 23:59:59 Pacific
        $this->publishedPool('2026-12-09 06:59:59'); // the day before
        $this->publishedPool('2026-12-10 07:00:00'); // today
        $user = $this->subscribedUser();
        $this->alertFor($user, $this->classification);

        $exitCode = Artisan::call('send-notifications:job-filter-alerts');

        assertEquals(Command::SUCCESS, $exitCode);
        $this->assertSentPools($user, [$firstSecond, $lastSecond]);
    }

    // leaves out pools that are hidden, closed or archived
    public function testSkipsHiddenClosedAndArchivedPools(): void
    {
        $visible = $this->publishedPool('2026-12-09 12:00:00');
        $this->publishedPool('2026-12-09 12:00:00', ['is_hidden' => true]);
        $this->publishedPool('2026-12-09 12:00:00', ['closing_date' => '2026-12-10 07:30:00']);
        $this->publishedPool('2026-12-09 12:00:00', ['archived_at' => '2026-12-10 07:45:00']);
        $user = $this->subscribedUser();
        $this->alertFor($user, $this->classification);

        $exitCode = Artisan::call('send-notifications:job-filter-alerts');

        assertEquals(Command::SUCCESS, $exitCode);
        $this->assertSentPools($user, [$visible]);
    }

    // matches on each filter field: department, eligibility, language, salary and keyword
    public function testMatchesOnEachFilterField(): void
    {
        $departmentA = Department::factory()->create();
        $departmentB = Department::factory()->create();
        $poolA = $this->publishedPool('2026-12-09 12:00:00', [
            'name' => ['en' => 'Zebra analyst', 'fr' => 'Analyste zèbre'],
            'department_id' => $departmentA->id,
            'area_of_selection' => PoolAreaOfSelection::PUBLIC->name,
            'advertisement_language' => PoolLanguage::ENGLISH->name,
            'classification_id' => Classification::factory()->create(['min_salary' => 50000, 'max_salary' => 60000])->id,
        ]);
        $poolB = $this->publishedPool('2026-12-09 13:00:00', [
            'department_id' => $departmentB->id,
            'area_of_selection' => PoolAreaOfSelection::EMPLOYEES->name,
            'advertisement_language' => PoolLanguage::FRENCH->name,
            'classification_id' => Classification::factory()->create(['min_salary' => 130000, 'max_salary' => 140000])->id,
        ]);
        $byDepartment = $this->subscribedUser();
        $this->alertFor($byDepartment, department: $departmentA);
        $byEligibility = $this->subscribedUser();
        $this->alertFor($byEligibility, eligibility: PoolAreaOfSelection::EMPLOYEES->name);
        $byLanguage = $this->subscribedUser();
        $this->alertFor($byLanguage, language: LanguageAbility::FRENCH->name);
        $bySalary = $this->subscribedUser();
        $this->alertFor($bySalary, salaryRange: SalaryRange::BETWEEN_40000_59999->name);
        $byKeyword = $this->subscribedUser();
        $this->alertFor($byKeyword, keyword: 'zebra');

        $exitCode = Artisan::call('send-notifications:job-filter-alerts');

        assertEquals(Command::SUCCESS, $exitCode);
        $this->assertSentPools($byDepartment, [$poolA]);
        $this->assertSentPools($byEligibility, [$poolB]);
        $this->assertSentPools($byLanguage, [$poolB]);
        $this->assertSentPools($bySalary, [$poolA]);
        $this->assertSentPools($byKeyword, [$poolA]);
    }

    // sends one email listing each pool once, when several of the user's alerts match it
    public function testListsPoolOnceWhenSeveralAlertsMatchIt(): void
    {
        $zebraPool = $this->publishedPool('2026-12-09 12:00:00', ['name' => ['en' => 'Zebra analyst', 'fr' => 'Analyste zèbre']]);
        $otherPool = $this->publishedPool('2026-12-09 13:00:00');
        $user = $this->subscribedUser();
        $this->alertFor($user, $this->classification); // matches both pools
        $this->alertFor($user, keyword: 'zebra'); // matches the zebra pool again

        $exitCode = Artisan::call('send-notifications:job-filter-alerts');

        assertEquals(Command::SUCCESS, $exitCode);
        $this->assertSentPools($user, [$zebraPool, $otherPool]);
    }

    // sends to users who turned on job alerts for their verified work email only
    public function testSendsToWorkEmailOnlyUser(): void
    {
        $pool = $this->publishedPool('2026-12-09 12:00:00');
        $user = $this->subscribedUser([
            'work_email' => 'work-email-user@gc.ca',
            'work_email_verified_at' => Carbon::now(),
            'enabled_email_notifications' => [],
            'enabled_work_email_notifications' => [NotificationFamily::JOB_ALERT->name],
        ]);
        $this->alertFor($user, $this->classification);

        $exitCode = Artisan::call('send-notifications:job-filter-alerts');

        assertEquals(Command::SUCCESS, $exitCode);
        $this->assertSentPools($user, [$pool]);
    }

    // ignores paused alerts, even when the user has another alert that is active
    public function testSkipsPausedAlerts(): void
    {
        $this->publishedPool('2026-12-09 12:00:00');
        $otherClassification = Classification::factory()->create();
        $onlyPaused = $this->subscribedUser();
        $this->alertFor($onlyPaused, $this->classification, paused: true);
        $pausedBesideActive = $this->subscribedUser();
        $this->alertFor($pausedBesideActive, $otherClassification); // active, matches nothing
        $this->alertFor($pausedBesideActive, $this->classification, paused: true);

        $exitCode = Artisan::call('send-notifications:job-filter-alerts');

        assertEquals(Command::SUCCESS, $exitCode);
        Notification::assertNothingSent();
    }

    // skips users who haven't turned on job alert emails
    public function testSkipsUsersWithoutJobAlertEmails(): void
    {
        $this->publishedPool('2026-12-09 12:00:00');
        $this->alertFor($this->subscribedUser(['enabled_email_notifications' => []]), $this->classification);

        $exitCode = Artisan::call('send-notifications:job-filter-alerts');

        assertEquals(Command::SUCCESS, $exitCode);
        Notification::assertNothingSent();
    }

    // skips users who deleted their account
    public function testSkipsDeletedUsers(): void
    {
        $this->publishedPool('2026-12-09 12:00:00');
        $user = $this->subscribedUser();
        $this->alertFor($user, $this->classification);
        $user->delete();

        $exitCode = Artisan::call('send-notifications:job-filter-alerts');

        assertEquals(Command::SUCCESS, $exitCode);
        Notification::assertNothingSent();
    }

    // skips users whose alerts match none of the new pools
    public function testSkipsUsersWhoseAlertsMatchNothing(): void
    {
        $this->publishedPool('2026-12-09 12:00:00');
        $this->alertFor($this->subscribedUser(), Classification::factory()->create());

        $exitCode = Artisan::call('send-notifications:job-filter-alerts');

        assertEquals(Command::SUCCESS, $exitCode);
        Notification::assertNothingSent();
    }
}
