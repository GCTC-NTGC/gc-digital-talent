<?php

namespace App\Providers;

use App\Redis\ManagedIdentityPhpRedisConnector;
use App\Reverb\ManagedIdentityRedisClientFactory;
use Illuminate\Support\ServiceProvider;
use Laravel\Reverb\Servers\Reverb\Publishing\RedisClientFactory;

/* Reverb scaling logs in to Redis with the app's managed identity when Laravel does (same Redis, same identity). */
class ReverbManagedIdentityProvider extends ServiceProvider
{
    public function register(): void
    {
        if (config('database.redis.client') === ManagedIdentityPhpRedisConnector::CLIENT) {
            $this->app->bind(RedisClientFactory::class, ManagedIdentityRedisClientFactory::class);
        }
    }
}
