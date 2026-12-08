<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Support\UnsubscribeSignature;
use Illuminate\Console\Command;
use Illuminate\Support\Str;

class GenerateUnsubscribeLink extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'notifications:unsubscribe-link
                            {user : The id, email address, or work email address of the user}
    ';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Generate a link that lets a user choose email notifications to unsubscribe from without signing in';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $identifier = (string) $this->argument('user');

        $user = Str::isUuid($identifier)
            ? User::find($identifier)
            : User::where('email', $identifier)
                ->orWhere('work_email', $identifier)
                ->first();

        if (! $user) {
            $this->error("User not found: $identifier");

            return Command::FAILURE;
        }

        $query = http_build_query([
            'user' => $user->id,
            'signature' => UnsubscribeSignature::sign($user->id),
        ]);

        $this->line(config('app.url').'/'.$user->preferredLocale().'/notifications/unsubscribe?'.$query);

        return Command::SUCCESS;
    }
}
