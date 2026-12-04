<?php

namespace App\Redis;

use Illuminate\Redis\Connectors\PhpRedisConnector;
use InvalidArgumentException;

/* phpredis connector that logs in with the app's managed identity. */
class ManagedIdentityPhpRedisConnector extends PhpRedisConnector
{
    /* REDIS_CLIENT value that selects this connector. */
    public const CLIENT = 'phpredis_managed_identity';

    public function __construct(protected ManagedIdentityCredentials $credentials) {}

    /* Also runs when Laravel reconnects a dropped connection, so a reconnect picks up a fresh token. */
    protected function createClient(array $config)
    {
        // without TLS, Azure drops the connection at login and phpredis only reports "read error on connection"
        if (($config['scheme'] ?? null) !== 'tls' && ! preg_match('#^(tls|ssl)://#', (string) ($config['host'] ?? ''))) {
            throw new InvalidArgumentException(ManagedIdentityCredentials::TLS_REQUIRED);
        }

        // phpredis would otherwise reconnect on its own, re-sending the original (possibly expired) token;
        // with no retries a dropped connection surfaces as "Connection lost" and Laravel rebuilds it through here
        return parent::createClient(array_merge($config, ['max_retries' => 0], $this->credentials->get()));
    }

    /* Also runs when Laravel rebuilds a dropped cluster connection, so a reconnect picks up a fresh token. */
    protected function createRedisClusterInstance(array $servers, array $options)
    {
        return parent::createRedisClusterInstance($servers, $this->clusterOptions($servers, $options));
    }

    /**
     * Cluster options with the managed identity login and TLS checked against the cache's host name.
     *
     * @param  string[]  $servers  seed nodes, e.g. tls://name.canadacentral.redis.azure.net:10000
     */
    public function clusterOptions(array $servers, array $options): array
    {
        $seed = (string) ($servers[0] ?? '');
        foreach ($servers as $server) {
            if (! preg_match('#^(tls|ssl)://#', (string) $server)) {
                throw new InvalidArgumentException(ManagedIdentityCredentials::TLS_REQUIRED);
            }
        }

        // other shards are reached by IP (from MOVED replies), so their certificate is checked against the cache's host name instead
        $context = $options['context'] ?? [];
        $context['ssl']['peer_name'] ??= parse_url($seed, PHP_URL_HOST);

        return array_merge($options, $this->credentials->get(), ['context' => $context]);
    }
}
