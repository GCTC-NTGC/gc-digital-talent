<?php

namespace App\Console\Commands;

use App\Enums\NotificationFamily;
use App\Events\CommandProducedResults;
use App\Models\User;
use App\Notifications\AdHocEmail;
use Illuminate\Console\Command;
use Illuminate\Database\Eloquent\Collection;

/**
 * Sends a notification to all users subscribed to job alerts.
 * This is a one-time send and the command can be deleted after it has been sent in prod.
 */
class SendNotificationsCustomJobAlerts extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'send-notifications:custom-job-alerts';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Send a one-time notification about custom job alerts.';

    /**
     * Execute the console command.
     *
     * @return int
     */
    public function handle()
    {
        $successCount = 0;
        $failureCount = 0;

        $users = User::whereNotNull('email')
            ->whereJsonContains('enabled_email_notifications', NotificationFamily::JOB_ALERT->name);
        $userCount = $users->count();

        if ($this->confirm('Do you wish to send notifications to '.$userCount.' users?')) {
            $progressBar = $this->output->createProgressBar($userCount);
            $notification = new AdHocEmail('f57d16d8-4146-4530-a735-e766c9f9cc4a', '9cd7fcfc-f056-490b-9b86-88c9bf0d4024');

            $users->chunkById(200, function (Collection $chunkOfUsers) use (&$successCount, &$failureCount, $progressBar, $notification) {
                /** @var User $user */
                foreach ($chunkOfUsers as $user) {
                    try {
                        $user->notify($notification);
                        $successCount++;
                    } catch (\Throwable $e) {
                        $this->error("Failed to queue notification for user $user->id: ".$e->getMessage());
                        $failureCount++;
                    } finally {
                        $progressBar->advance();
                    }
                }
            });
            $this->newLine();

            $resultSet = [
                'Success' => $successCount,
                'Failure' => $failureCount,
            ];
            CommandProducedResults::dispatch($this->getName(), $resultSet);
            $this->table(['Metric', 'Count'], collect($resultSet)->map(fn ($v, $k) => [$k, $v]));

            if ($failureCount > 0) {
                return Command::FAILURE;
            } else {
                return Command::SUCCESS;
            }
        } else {
            $this->info('Notification sending cancelled');

            return Command::SUCCESS;
        }
    }
}
