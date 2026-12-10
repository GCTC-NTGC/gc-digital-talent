<?php

namespace App\Console\Commands;

use App\Builders\PoolBuilder;
use App\Enums\NotificationFamily;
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
    protected $description = 'Send notifications to users about that they have opted into by filter alerts.';

    /**
     * Execute the console command.
     *
     * @return int
     */
    public function handle()
    {
        // if feature flag not enabled, then return early
        if (! config('feature.job_alerts_2')) {
            return Command::SUCCESS;
        }

        $this->info('SendNotificationsJobFilterAlerts running at '.Carbon::now()->toDateTimeString().'.');

        $successCount = 0;
        $failureCount = 0;

        // assuming this command is running at 01:00 Vancouver PCT timezone or UTC-7
        // converted to UTC because published_at is stored in UTC and queries bind dates without converting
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

        // each pool's email entry is built once and shared by every user's email; matches refer to it by position
        $newPoolIds = $newPools->pluck('id');
        $poolPositions = $newPoolIds->flip()->all();
        $poolEntries = $newPools->map(fn (Pool $pool) => [
            'poolId' => $pool->id,
            'poolNameEn' => $pool->name['en'],
            'poolNameFr' => $pool->name['fr'],
            'displayNameEn' => $pool->display_name['display']['en'],
            'displayNameFr' => $pool->display_name['display']['fr'],
        ])->all();

        // users in chunks, matching and sending as we go, so memory stays flat however many users match
        User::where(fn ($query) => $query
            ->whereJsonContains('enabled_email_notifications', NotificationFamily::JOB_ALERT->name)
            // ->orWhereJsonContains('enabled_in_app_notifications', NotificationFamily::JOB_ALERT->name) TODO in #18922
            ->orWhereJsonContains('enabled_work_email_notifications', NotificationFamily::JOB_ALERT->name))
            ->whereHas('jobAlerts', fn ($query) => $query->where('is_paused', false))
            ->with(['jobAlerts' => fn ($query) => $query
                ->where('is_paused', false)
                ->with(['jobAlertFilter.departments', 'jobAlertFilter.classifications'])])
            ->chunkById(200, function (Collection $users) use ($newPoolIds, $poolPositions, $poolEntries, &$successCount, &$failureCount) {
                foreach ($users as $user) {
                    // keyed by position, so a pool matched by several of the user's alerts is listed once
                    $matches = [];
                    foreach ($user->jobAlerts as $jobAlert) {
                        $args = $jobAlert->jobAlertFilter->toSearchArgs();
                        /** @var PoolBuilder $query */
                        $query = Pool::query();
                        $matchedIds = $query
                            ->keywordSearch($args['keywordSearch'] ?? null)
                            ->whereAreaOfSelectionIn($args['eligibility'] ?? null)
                            ->whereDepartmentsIn($args['departments'] ?? null)
                            ->whereClassificationsIn($args['classifications'] ?? null)
                            ->whereLanguagesIn($args['languages'] ?? null)
                            ->whereSalaryRangeIn($args['salaryRange'] ?? null)
                            ->whereIn('id', $newPoolIds)
                            ->pluck('id');

                        foreach ($matchedIds as $poolId) {
                            $matches[$poolPositions[$poolId]] = true;
                        }
                    }

                    if ($matches === []) {
                        continue;
                    }

                    try {
                        $user->notify(new JobFilterAlert(array_map(fn ($position) => $poolEntries[$position], array_keys($matches))));
                        $successCount++;
                    } catch (Throwable $e) {
                        // best-effort: log and continue
                        $this->error('Failed to send job alert notification to user '.$user->id.'. '.$e->getMessage());
                        $failureCount++;
                    }
                }
            });

        $this->info("Success: $successCount Failure: $failureCount");
        if ($failureCount > 0) {
            return Command::FAILURE;
        } else {
            return Command::SUCCESS;
        }
    }
}
