<?php

namespace App\Providers;

use App\Redis\ManagedIdentityPhpRedisConnector;
use Illuminate\Redis\RedisManager;
use Illuminate\Support\ServiceProvider;

/* Adds a Redis client that logs in with the app's managed identity instead of an access key (REDIS_CLIENT=phpredis_managed_identity). */
class RedisManagedIdentityProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->afterResolving('redis', function (RedisManager $redis) {
            $redis->extend(ManagedIdentityPhpRedisConnector::CLIENT, fn () => app(ManagedIdentityPhpRedisConnector::class));
        });
    }
}
