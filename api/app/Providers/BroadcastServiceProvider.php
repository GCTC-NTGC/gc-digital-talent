<?php

namespace App\Providers;

use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\ServiceProvider;

class BroadcastServiceProvider extends ServiceProvider
{
    /**
     * Bootstrap any application services.
     *
     * @return void
     */
    public function boot()
    {
        // The app authenticates with bearer tokens, not the session
        Broadcast::routes(['middleware' => ['auth:api', 'throttle:broadcasting']]);

        require base_path('routes/channels.php');
    }
}
