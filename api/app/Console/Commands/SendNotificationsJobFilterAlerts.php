<?php

namespace App\Console\Commands;

use App\Builders\PoolBuilder;
use App\Enums\NotificationFamily;
use App\Events\CommandProducedResults;
use App\Models\JobAlertFilter;
use App\Models\Pool;
use App\Models\User;
use App\Notifications\JobFilterAlert;
use Illuminate\Console\Command;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Throwable;

class SendNotificationsJobFilterAlerts extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'send-notifications:job-filter-alerts';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Send notifications to users about new pools matching their job alerts.';

    /**
     * Execute the console command.
     *
     * @return int
     */
    public function handle()
    {
        // if feature flag not enabled, then return early
        if (! config('feature.job_alerts_2')) {
            $this->info('JOB_ALERTS_2 is INACTIVE, early return on SendNotificationsJobFilterAlerts');

            return Command::SUCCESS;
        }

        $this->info('SendNotificationsJobFilterAlerts running at '.Carbon::now()->toDateTimeString().'.');

        // assuming this command is running at 01:00 Vancouver PCT timezone or UTC-7
        // kept as UTC strings: published_at is stored in UTC, and dates passed to a query aren't converted
        $startOfSpan = Carbon::yesterday('America/Vancouver')->setTimezone('Etc/UTC')->toDateTimeString();
        $endOfSpan = Carbon::today('America/Vancouver')->setTimezone('Etc/UTC')->toDateTimeString(); // exclusive

        $successCount = 0; // users notified
        $failureCount = 0; // users errored notification

        $newPools = Pool::with('classification')
            ->wherePublished()
            ->whereNotArchived()
            ->whereNotHidden()
            ->whereNotClosed()
            ->where('published_at', '>=', $startOfSpan)
            ->where('published_at', '<', $endOfSpan)
            ->get();

        $this->info('Found '.$newPools->count().' pools.');
        if ($newPools->isEmpty()) {
            return Command::SUCCESS;
        }

        // each pool's email entry is built once and shared by every user's email
        $poolEntries = $newPools->mapWithKeys(fn (Pool $pool) => [$pool->id => [
            'poolId' => $pool->id,
            'poolNameEn' => $pool->name['en'],
            'poolNameFr' => $pool->name['fr'],
            'displayNameEn' => $pool->display_name['display']['en'],
            'displayNameFr' => $pool->display_name['display']['fr'],
        ]])->all();
        $newPoolIds = array_keys($poolEntries);

        // users in chunks, matching and sending as we go, so memory stays flat however many users match
        User::where(
            fn ($query) => $query
                ->whereJsonContains('enabled_email_notifications', NotificationFamily::JOB_ALERT->name)
                // ->orWhereJsonContains('enabled_in_app_notifications', NotificationFamily::JOB_ALERT->name) TODO in #18922
                ->orWhereJsonContains('enabled_work_email_notifications', NotificationFamily::JOB_ALERT->name)
        )
            ->whereHas('jobAlerts', fn ($query) => $query->where('is_paused', false))
            ->with(['jobAlerts' => fn ($query) => $query
                ->where('is_paused', false)
                ->with(['jobAlertFilter.departments', 'jobAlertFilter.classifications'])])
            ->chunkById(200, function (Collection $users) use ($newPoolIds, $poolEntries, &$successCount, &$failureCount) {
                foreach ($users as $user) {
                    $matches = $user->jobAlerts
                        ->flatMap(fn ($jobAlert) => $this->matchingPoolIds($jobAlert->jobAlertFilter, $newPoolIds))
                        ->unique();

                    if ($matches->isEmpty()) {
                        continue;
                    }

                    try {
                        $user->notify(new JobFilterAlert(collect($poolEntries)->only($matches)->values()->all()));
                        $successCount++;
                    } catch (Throwable $e) {
                        // best-effort: log and continue
                        $this->error('Failed to send job alert notification to user '.$user->id.'. '.$e->getMessage());
                        $failureCount++;
                    }
                }
            });

        CommandProducedResults::dispatch($this->getName(), [
            'New pools' => count($poolEntries),
            'Users notified' => $successCount,
            'Users failed' => $failureCount,
        ]);

        $this->info("Success: $successCount Failure: $failureCount");
        if ($failureCount > 0) {
            return Command::FAILURE;
        } else {
            return Command::SUCCESS;
        }
    }

    /**
     * The ids of the given pools that match the filter, using the same scopes as publishedPoolsSearch.
     *
     * @param  array<int, string>  $poolIds
     * @return Collection<int, string>
     */
    private function matchingPoolIds(JobAlertFilter $filter, array $poolIds): Collection
    {
        $args = $filter->toSearchArgs();

        /** @var PoolBuilder $query */
        $query = Pool::query();

        return $query
            ->keywordSearch($args['keywordSearch'] ?? null)
            ->whereAreaOfSelectionIn($args['eligibility'] ?? null)
            ->whereDepartmentsIn($args['departments'] ?? null)
            ->whereClassificationsIn($args['classifications'] ?? null)
            ->whereLanguagesIn($args['languages'] ?? null)
            ->whereSalaryRangeIn($args['salaryRange'] ?? null)
            ->whereIn('id', $poolIds)
            ->pluck('id');
    }
}
