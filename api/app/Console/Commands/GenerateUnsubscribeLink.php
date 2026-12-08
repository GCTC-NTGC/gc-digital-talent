<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Support\UnsubscribeSignature;
use Illuminate\Console\Command;

class GenerateUnsubscribeLink extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'notifications:unsubscribe-link
                            {email : The contact or work email address to unsubscribe}
    ';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Generate a link that lets the owner of an email address choose email notifications to unsubscribe from without signing in';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $email = UnsubscribeSignature::normalize((string) $this->argument('email'));

        // Only needed for the link's language, and to refuse addresses that no one has.
        $user = User::whereRaw('lower(email) = ?', [$email])
            ->orWhereRaw('lower(work_email) = ?', [$email])
            ->first();

        if (! $user) {
            $this->error("No user has the email address: $email");

            return Command::FAILURE;
        }

        $query = http_build_query([
            'email' => $email,
            'signature' => UnsubscribeSignature::sign($email),
        ]);

        $this->line(config('app.url').'/'.$user->preferredLocale().'/notifications/unsubscribe?'.$query);

        return Command::SUCCESS;
    }
}
