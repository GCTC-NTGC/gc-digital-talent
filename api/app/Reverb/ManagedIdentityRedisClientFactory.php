<?php

namespace App\Reverb;

use App\Redis\ManagedIdentityCredentials;
use Clue\React\Redis\Client;
use Illuminate\Support\Facades\Log;
use InvalidArgumentException;
use Laravel\Reverb\Servers\Reverb\Publishing\RedisClientFactory;
use React\EventLoop\LoopInterface;
use React\Promise\PromiseInterface;
use Throwable;

use function React\Promise\reject;
use function React\Promise\Timer\timeout;

/* Reverb's Redis client factory, logging in with the app's managed identity. */
class ManagedIdentityRedisClientFactory extends RedisClientFactory
{
    /* How often each connection is checked. */
    public const PING_SECONDS = 60;

    /* How long a check waits for Redis to answer. */
    public const PING_TIMEOUT_SECONDS = 10;

    /* Reconnect this long before the token expires. Shorter than the token cache margin, so the reconnect gets a new token. */
    public const RELOGIN_MARGIN_SECONDS = 240;

    public function __construct(protected ManagedIdentityCredentials $credentials) {}

    /* Reverb calls this on every connect and reconnect, so a reconnect picks up a fresh token. */
    public function make(LoopInterface $loop, string $redisUrl): PromiseInterface
    {
        if (! str_starts_with($redisUrl, 'rediss://')) {
            Log::error('Reverb can\'t connect to Redis: '.ManagedIdentityCredentials::TLS_REQUIRED);

            return reject(new InvalidArgumentException(ManagedIdentityCredentials::TLS_REQUIRED));
        }

        try {
            $credentials = $this->credentials->get();
        } catch (Throwable $e) {
            Log::error('Reverb can\'t get a managed identity token for Redis: '.$e->getMessage());

            // rejecting lets Reverb retry, instead of the exception stopping the event loop
            return reject($e);
        }

        // clue/redis-react only sends AUTH <password>, Entra needs AUTH <username> <password>
        // (Redis commands are sent through Client::__call)
        // Reverb's own logger only prints with --debug, so problems are logged to the app log (warnings and errors reach Azure)
        return parent::make($loop, $redisUrl)->then(
            fn (Client $client) => $client->auth($credentials['username'], $credentials['password'])->then( // @phpstan-ignore method.notFound
                function () use ($loop, $client, $credentials) {
                    Log::info('Reverb connected to Redis.');
                    $this->keepAlive($loop, $client, $credentials['password']);

                    return $client;
                },
                function (Throwable $e) use ($client) {
                    Log::error('Reverb\'s Redis login failed: '.$e->getMessage());
                    $client->close();
                    throw $e;
                },
            ),
            function (Throwable $e) {
                Log::error('Reverb can\'t connect to Redis: '.$e->getMessage());
                throw $e;
            },
        );
    }

    /*
     * Reverb only reconnects when a connection closes, and it drops events silently on a connection that stopped working.
     * So close the connection when Redis stops answering, and before the token expires
     * (a subscribed connection can't send AUTH again). Reverb then reconnects with a fresh token and sends any events it queued.
     */
    public function keepAlive(LoopInterface $loop, Client $client, string $token): void
    {
        $closingForNewToken = false;

        $timers = [
            $loop->addPeriodicTimer(self::PING_SECONDS, function () use ($loop, $client) {
                timeout($client->ping(), self::PING_TIMEOUT_SECONDS, $loop) // @phpstan-ignore method.notFound
                    ->catch(function (Throwable $e) use ($client) {
                        Log::warning('Reverb\'s Redis connection stopped answering, reconnecting: '.$e->getMessage());
                        $client->close();
                    });
            }),
        ];

        $expiresAt = $this->tokenExpiry($token);
        if ($expiresAt !== null) {
            $timers[] = $loop->addTimer(
                max(self::PING_SECONDS, $expiresAt - time() - self::RELOGIN_MARGIN_SECONDS),
                function () use ($client, &$closingForNewToken) {
                    Log::info('Reverb\'s Redis token expires soon, reconnecting with a new one.');
                    $closingForNewToken = true;
                    $client->close();
                },
            );
        }

        $client->on('close', function () use ($loop, $timers, &$closingForNewToken) {
            foreach ($timers as $timer) {
                $loop->cancelTimer($timer);
            }

            if (! $closingForNewToken) {
                Log::warning('Reverb\'s Redis connection closed, reconnecting.');
            }
        });
    }

    protected function tokenExpiry(string $token): ?int
    {
        $payload = json_decode(base64_decode(strtr(explode('.', $token)[1] ?? '', '-_', '+/')), true);

        return is_numeric($payload['exp'] ?? null) ? (int) $payload['exp'] : null;
    }
}
