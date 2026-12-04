<?php

namespace Tests\Unit;

use App\Contracts\ManagedIdentityService;
use App\Providers\ReverbManagedIdentityProvider;
use App\Redis\ManagedIdentityCredentials;
use App\Redis\ManagedIdentityPhpRedisConnector;
use App\Reverb\ManagedIdentityRedisClientFactory;
use App\Services\DummyManagedIdentityService;
use Clue\React\Redis\Client;
use Illuminate\Redis\RedisManager;
use Illuminate\Support\Facades\Log;
use InvalidArgumentException;
use Laravel\Reverb\Servers\Reverb\Publishing\RedisClientFactory;
use Mockery;
use React\EventLoop\Loop;
use React\EventLoop\LoopInterface;
use React\EventLoop\TimerInterface;
use ReflectionMethod;
use RuntimeException;
use Tests\TestCase;
use TypeError;

use function React\Promise\reject;

class RedisManagedIdentityTest extends TestCase
{
    protected function jwt(array $claims): string
    {
        $encode = fn (array $part) => rtrim(strtr(base64_encode(json_encode($part)), '+/', '-_'), '=');

        return $encode(['alg' => 'none']).'.'.$encode($claims).'.signature';
    }

    protected function credentialsFor(string $token): ManagedIdentityCredentials
    {
        $identityService = Mockery::mock(ManagedIdentityService::class);
        $identityService->shouldReceive('getAccessToken')->with('https://redis.azure.com')->andReturn($token);

        return new ManagedIdentityCredentials($identityService);
    }

    public function testUsesObjectIdAsUsernameAndTokenAsPassword(): void
    {
        $token = $this->jwt(['oid' => '0a8dace4-2b4d-44fc-919a-6ec7b281c580', 'aud' => 'https://redis.azure.com']);

        $this->assertSame(
            ['username' => '0a8dace4-2b4d-44fc-919a-6ec7b281c580', 'password' => $token],
            $this->credentialsFor($token)->get(),
        );
    }

    public function testTokenWithoutObjectIdThrows(): void
    {
        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage('no oid claim');

        $this->credentialsFor($this->jwt(['aud' => 'https://redis.azure.com']))->get();
    }

    public function testDummyIdentityServiceTokenHasObjectId(): void
    {
        $credentials = (new ManagedIdentityCredentials(new DummyManagedIdentityService()))->get();

        $this->assertSame('00000000-0000-0000-0000-000000000000', $credentials['username']);
    }

    public function testDefaultClientsAreUnchanged(): void
    {
        $this->app->register(ReverbManagedIdentityProvider::class, true);

        $this->assertNotInstanceOf(ManagedIdentityRedisClientFactory::class, app(RedisClientFactory::class));
        $this->assertNotInstanceOf(ManagedIdentityPhpRedisConnector::class, $this->redisConnector());
    }

    public function testManagedIdentityClientSwapsLaravelAndReverbClients(): void
    {
        config(['database.redis.client' => ManagedIdentityPhpRedisConnector::CLIENT]);
        $this->app->forgetInstance('redis');
        $this->app->register(ReverbManagedIdentityProvider::class, true);

        $this->assertInstanceOf(ManagedIdentityRedisClientFactory::class, app(RedisClientFactory::class));
        $this->assertInstanceOf(ManagedIdentityPhpRedisConnector::class, $this->redisConnector());
    }

    /* The value DEV had: no scheme, so phpredis connected without TLS and Azure dropped the login. */
    public function testRedisUrlWithoutTlsFailsWithClearMessage(): void
    {
        config([
            'database.redis.client' => ManagedIdentityPhpRedisConnector::CLIENT,
            'database.redis.default.url' => 'redis-dev-talent.canadacentral.redis.azure.net:10000',
        ]);
        $this->app->forgetInstance('redis');

        $this->expectException(InvalidArgumentException::class);
        $this->expectExceptionMessage('REDIS_URL must start with rediss://');

        app('redis')->connection('default');
    }

    public function testRedissUrlIsParsedAsTls(): void
    {
        $parsed = (new ReflectionMethod(RedisManager::class, 'parseConnectionConfiguration'))
            ->invoke(app('redis'), ['url' => 'rediss://redis-dev-talent.canadacentral.redis.azure.net:10000']);

        $this->assertSame('tls', $parsed['scheme']);
    }

    /* The OSS cluster connection logs in with the managed identity and checks every shard's certificate against the cache's host name. */
    public function testClusterOptionsAddLoginAndPeerName(): void
    {
        $token = $this->jwt(['oid' => '0a8dace4-2b4d-44fc-919a-6ec7b281c580']);

        $options = (new ManagedIdentityPhpRedisConnector($this->credentialsFor($token)))
            ->clusterOptions(['tls://redis-dev-talent.canadacentral.redis.azure.net:10000'], ['prefix' => '{dev}_']);

        $this->assertSame('0a8dace4-2b4d-44fc-919a-6ec7b281c580', $options['username']);
        $this->assertSame($token, $options['password']);
        $this->assertSame('{dev}_', $options['prefix']);
        $this->assertSame('redis-dev-talent.canadacentral.redis.azure.net', $options['context']['ssl']['peer_name']);
    }

    public function testClusteredConnectionWithoutTlsFailsWithClearMessage(): void
    {
        config([
            'database.redis.client' => ManagedIdentityPhpRedisConnector::CLIENT,
            'database.redis.clusters.clustered.0.url' => 'redis://redis-dev-talent.canadacentral.redis.azure.net:10000',
        ]);
        $this->app->forgetInstance('redis');

        $this->expectException(InvalidArgumentException::class);
        $this->expectExceptionMessage('REDIS_URL must start with rediss://');

        app('redis')->connection('clustered');
    }

    public function testClusteredConnectionSeedUsesTls(): void
    {
        config(['database.redis.clusters.clustered.0.url' => 'rediss://redis-dev-talent.canadacentral.redis.azure.net:10000']);
        $this->app->forgetInstance('redis');

        $parsed = (new ReflectionMethod(RedisManager::class, 'parseConnectionConfiguration'))
            ->invoke(app('redis'), config('database.redis.clusters.clustered.0'));
        $seed = (new ReflectionMethod(ManagedIdentityPhpRedisConnector::class, 'buildClusterConnectionString'))
            ->invoke(new ManagedIdentityPhpRedisConnector($this->credentialsFor($this->jwt(['oid' => 'x']))), $parsed);

        $this->assertSame('tls://redis-dev-talent.canadacentral.redis.azure.net:10000', $seed);
    }

    /* Lighthouse only switches to the cluster connection on Azure; local docker Redis isn't clustered. */
    public function testLighthouseUsesClusteredConnectionWithManagedIdentity(): void
    {
        $connection = fn () => (require config_path('lighthouse.php'))['subscriptions']['broadcasters']['echo']['connection'];

        putenv('REDIS_CLIENT');
        $this->assertSame('default', $connection());

        putenv('REDIS_CLIENT='.ManagedIdentityPhpRedisConnector::CLIENT);
        try {
            $this->assertSame('clustered', $connection());
        } finally {
            putenv('REDIS_CLIENT');
        }
    }

    public function testReverbRejectsUrlWithoutTls(): void
    {
        $credentials = Mockery::mock(ManagedIdentityCredentials::class);
        $credentials->shouldNotReceive('get');

        $error = null;
        (new ManagedIdentityRedisClientFactory($credentials))
            ->make(Loop::get(), 'redis://redis-dev-talent.canadacentral.redis.azure.net:10000')
            ->catch(function ($e) use (&$error) {
                $error = $e;
            });

        $this->assertInstanceOf(InvalidArgumentException::class, $error);
        $this->assertStringContainsString('rediss://', $error->getMessage());
    }

    public function testReverbAcceptsRedissUrl(): void
    {
        // credentials are only fetched once the URL passes the TLS check
        $credentials = Mockery::mock(ManagedIdentityCredentials::class);
        $credentials->shouldReceive('get')->once()->andThrow(new RuntimeException('credentials reached'));

        $error = null;
        (new ManagedIdentityRedisClientFactory($credentials))
            ->make(Loop::get(), 'rediss://redis-dev-talent.canadacentral.redis.azure.net:10000')
            ->catch(function ($e) use (&$error) {
                $error = $e;
            });

        $this->assertSame('credentials reached', $error?->getMessage());
    }

    /* Reverb's failure handler only accepts an Exception, so an Error must not reach it as is. */
    public function testReverbWrapsTokenErrorsInException(): void
    {
        Log::spy();
        $credentials = Mockery::mock(ManagedIdentityCredentials::class);
        $credentials->shouldReceive('get')->once()->andThrow(new TypeError('bad token response'));

        $error = null;
        (new ManagedIdentityRedisClientFactory($credentials))
            ->make(Loop::get(), 'rediss://redis-dev-talent.canadacentral.redis.azure.net:10000')
            ->catch(function ($e) use (&$error) {
                $error = $e;
            });

        $this->assertInstanceOf(RuntimeException::class, $error);
        $this->assertSame('bad token response', $error->getMessage());
        $this->assertInstanceOf(TypeError::class, $error->getPrevious());
    }

    /* A loop that records timers instead of running them. */
    protected function fakeLoop(array &$periodic, array &$timers, int &$cancelled): LoopInterface
    {
        $loop = Mockery::mock(LoopInterface::class);
        $loop->shouldReceive('addPeriodicTimer')->andReturnUsing(function ($interval, $callback) use (&$periodic) {
            $periodic[] = [$interval, $callback];

            return Mockery::mock(TimerInterface::class);
        });
        $loop->shouldReceive('addTimer')->andReturnUsing(function ($interval, $callback) use (&$timers) {
            $timers[] = [$interval, $callback];

            return Mockery::mock(TimerInterface::class);
        });
        $loop->shouldReceive('cancelTimer')->andReturnUsing(function () use (&$cancelled) {
            $cancelled++;
        });

        return $loop;
    }

    /* A connection that stopped working must be closed, or Reverb never reconnects and events are lost. */
    public function testReverbClosesConnectionWhenRedisStopsAnswering(): void
    {
        Log::spy();
        $periodic = $timers = [];
        $cancelled = 0;
        $client = Mockery::mock(Client::class);
        $client->shouldReceive('on');
        $client->shouldReceive('ping')->andReturn(reject(new RuntimeException('no answer')));
        $client->shouldReceive('close')->once();

        (new ManagedIdentityRedisClientFactory(Mockery::mock(ManagedIdentityCredentials::class)))
            ->keepAlive($this->fakeLoop($periodic, $timers, $cancelled), $client, $this->jwt(['exp' => time() + 3600]));

        $this->assertSame(ManagedIdentityRedisClientFactory::PING_SECONDS, $periodic[0][0]);
        $periodic[0][1]();

        Log::shouldHaveReceived('warning')->withArgs(fn ($message) => str_contains($message, 'stopped answering'))->once();
    }

    public function testReverbReconnectsBeforeTokenExpires(): void
    {
        Log::spy();
        $periodic = $timers = [];
        $cancelled = 0;
        $closeHandler = null;
        $client = Mockery::mock(Client::class);
        $client->shouldReceive('on')->with('close', Mockery::capture($closeHandler));
        $client->shouldReceive('close')->once();

        (new ManagedIdentityRedisClientFactory(Mockery::mock(ManagedIdentityCredentials::class)))
            ->keepAlive($this->fakeLoop($periodic, $timers, $cancelled), $client, $this->jwt(['exp' => time() + 3600]));

        [$delay, $reconnect] = $timers[0];
        $this->assertEqualsWithDelta(3600 - ManagedIdentityRedisClientFactory::RELOGIN_MARGIN_SECONDS, $delay, 5);
        $reconnect();

        // once closed, the timers stop so the next connection doesn't get closed by the old ones
        $closeHandler();
        $this->assertSame(2, $cancelled);

        // a planned token refresh isn't a problem, so it isn't logged as a warning
        Log::shouldNotHaveReceived('warning');
    }

    public function testReverbLogsUnexpectedClose(): void
    {
        Log::spy();
        $periodic = $timers = [];
        $cancelled = 0;
        $closeHandler = null;
        $client = Mockery::mock(Client::class);
        $client->shouldReceive('on')->with('close', Mockery::capture($closeHandler));

        (new ManagedIdentityRedisClientFactory(Mockery::mock(ManagedIdentityCredentials::class)))
            ->keepAlive($this->fakeLoop($periodic, $timers, $cancelled), $client, $this->jwt(['exp' => time() + 3600]));

        $closeHandler();

        Log::shouldHaveReceived('warning')->withArgs(fn ($message) => str_contains($message, 'connection closed'))->once();
    }

    /* Azure only keeps warnings, so a reconnect after an unexpected close is a warning, but the first connect isn't. */
    public function testReverbLogsReconnectAfterUnexpectedClose(): void
    {
        Log::spy();
        $periodic = $timers = [];
        $cancelled = 0;
        $closeHandler = null;
        $client = Mockery::mock(Client::class);
        $client->shouldReceive('on')->with('close', Mockery::capture($closeHandler));
        $loop = $this->fakeLoop($periodic, $timers, $cancelled);
        $factory = new ManagedIdentityRedisClientFactory(Mockery::mock(ManagedIdentityCredentials::class));
        $token = $this->jwt(['exp' => time() + 3600]);

        $factory->onConnected($loop, $client, $token);
        Log::shouldNotHaveReceived('warning');

        $closeHandler();
        $factory->onConnected($loop, $client, $token);

        Log::shouldHaveReceived('warning')->withArgs(fn ($message) => str_contains($message, 'reconnected'))->once();
    }

    public function testReverbDoesNotLogReconnectAfterTokenRefresh(): void
    {
        Log::spy();
        $periodic = $timers = [];
        $cancelled = 0;
        $closeHandler = null;
        $client = Mockery::mock(Client::class);
        $client->shouldReceive('on')->with('close', Mockery::capture($closeHandler));
        $client->shouldReceive('close');
        $loop = $this->fakeLoop($periodic, $timers, $cancelled);
        $factory = new ManagedIdentityRedisClientFactory(Mockery::mock(ManagedIdentityCredentials::class));
        $token = $this->jwt(['exp' => time() + 3600]);

        $factory->onConnected($loop, $client, $token);
        $timers[0][1]();
        $closeHandler();
        $factory->onConnected($loop, $client, $token);

        Log::shouldNotHaveReceived('warning');
    }

    /* A token close to expiry makes Reverb reconnect every minute, so it's worth a warning. */
    public function testReverbWarnsWhenTokenIsAboutToExpire(): void
    {
        Log::spy();
        $periodic = $timers = [];
        $cancelled = 0;
        $client = Mockery::mock(Client::class);
        $client->shouldReceive('on');

        (new ManagedIdentityRedisClientFactory(Mockery::mock(ManagedIdentityCredentials::class)))
            ->keepAlive($this->fakeLoop($periodic, $timers, $cancelled), $client, $this->jwt(['exp' => time() + 200]));

        $this->assertSame(ManagedIdentityRedisClientFactory::PING_SECONDS, $timers[0][0]);
        Log::shouldHaveReceived('warning')->withArgs(fn ($message) => str_contains($message, 'expires in under 5 minutes'))->once();
    }

    protected function redisConnector(): object
    {
        return (new ReflectionMethod(app('redis'), 'connector'))->invoke(app('redis'));
    }
}
