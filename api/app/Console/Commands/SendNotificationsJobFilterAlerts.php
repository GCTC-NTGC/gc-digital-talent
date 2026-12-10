<?php

namespace App\Console\Commands;

use App\Enums\NotificationFamily;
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
        $startOfSpan = Carbon::yesterday('America/Vancouver');
        $endOfSpan = Carbon::today('America/Vancouver'); // exclusive

        $successCount = 0; // users notified
        $failureCount = 0; // users errored notification

        User::where(fn ($query) => $query
            ->whereJsonContains('enabled_email_notifications', NotificationFamily::JOB_ALERT->name)
            // ->orWhereJsonContains('enabled_in_app_notifications', NotificationFamily::JOB_ALERT->name) TODO in #18922
            ->orWhereJsonContains('enabled_work_email_notifications', NotificationFamily::JOB_ALERT->name))
            ->where(/* statement that asserts a user has one or more active job filter alerts */)
            ->chunk(200, function (Collection $users) use (&$successCount, &$failureCount) {
                foreach ($users as $user) {
                    // load user's active job filter alerts
                    // then use them to query for pools posted from
                    // $startOfSpan TO $endOfSpan
                    // then generate a list of pools deduplicated

                    // if (non-zero pools match count)
                    $notification = new JobFilterAlert([/* array of pools matched */]);
                    try {
                        $user->notify($notification);
                        $successCount++;
                    } catch (Throwable $e) {
                        $this->error('PLACEHOLDER ERROR');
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
