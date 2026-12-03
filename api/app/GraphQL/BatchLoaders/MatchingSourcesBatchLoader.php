<?php

namespace App\GraphQL\BatchLoaders;

use App\Models\User;
use GraphQL\Deferred;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;

/**
 * Batches per-source match lookups for a page of users into one query per source.
 * All users passed to one instance must share the same filters.
 */
final class MatchingSourcesBatchLoader
{
    /** @var array<string, true> keyed by user id */
    protected array $userIds = [];

    /** @var array<string, Collection<int, Model>> keyed by user_id */
    protected array $results = [];

    protected bool $hasResolved = false;

    /**
     * @param  string  $relation  the User relation holding this source's matches
     * @param  array<string, mixed>  $filters  match filters from the request's applicant filter
     * @param  string  $matchMethod  see TalentRequestSource::matchMethod()
     */
    public function __construct(
        protected string $relation,
        protected array $filters,
        protected string $matchMethod = 'whereMatchesTalentRequest',
    ) {}

    public function load(string $userId): Deferred
    {
        $this->userIds[$userId] = true;

        return new Deferred(function () use ($userId) {
            if (! $this->hasResolved) {
                $this->resolve();
            }

            return $this->results[$userId] ?? new Collection();
        });
    }

    protected function resolve(): void
    {
        $relation = (new User())->{$this->relation}();
        $foreignKey = $relation->getForeignKeyName();
        $method = $this->matchMethod;

        $matches = $relation->getRelated()->newQuery()
            ->whereIn($foreignKey, array_keys($this->userIds))
            ->{$method}($this->filters)
            ->whereAuthorizedToView()
            ->get()
            ->groupBy($foreignKey);

        foreach (array_keys($this->userIds) as $userId) {
            $this->results[$userId] = $matches->get($userId) ?? new Collection();
        }

        $this->hasResolved = true;
    }
}
