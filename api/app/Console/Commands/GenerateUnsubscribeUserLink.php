<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Support\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Str;

class GenerateUnsubscribeUserLink extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'notifications:unsubscribe-user-link
                            {userId : The ID of the user to unsubscribe}
    ';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Generate a link that lets a user choose contact and work email notifications to unsubscribe from without signing in';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $userId = Signature::normalizeUserId((string) $this->argument('userId'));

        // Only needed for the link's language, and to refuse IDs that no one has.
        $user = Str::isUuid($userId) ? User::find($userId) : null;

        if (! $user) {
            $this->error("No user has the ID: $userId");

            return Command::FAILURE;
        }

        $query = http_build_query([
            'userId' => $userId,
            'signature' => Signature::signUnsubscribeUser($userId),
        ]);

        $this->line(config('app.url').'/'.$user->preferredLocale().'/notifications/unsubscribe?'.$query);

        return Command::SUCCESS;
    }
}
