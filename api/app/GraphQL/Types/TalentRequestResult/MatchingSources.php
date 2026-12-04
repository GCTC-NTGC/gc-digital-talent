<?php

namespace App\GraphQL\Types\TalentRequestResult;

use App\Enums\TalentRequestSource;
use App\GraphQL\BatchLoaders\MatchingSourcesBatchLoader;
use App\Models\User;
use GraphQL\Deferred;
use GraphQL\Type\Definition\ResolveInfo;
use Nuwave\Lighthouse\Execution\BatchLoader\BatchLoaderRegistry;

/** Resolves a TalentRequestResult source field to the records the caller is authorized to view. */
final class MatchingSources
{
    // each matching*Sources field name is the User relation name for that source
    public function __invoke(User $user, array $args, $context, ResolveInfo $info): Deferred|iterable
    {
        if ($user->relationLoaded($info->fieldName)) {
            return $user->getRelation($info->fieldName);
        }

        $source = collect(TalentRequestSource::cases())
            ->first(fn (TalentRequestSource $source) => $source->matchRelation() === $info->fieldName);

        if (! $source) {
            return [];
        }

        $loader = BatchLoaderRegistry::instance(
            $info->path,
            fn () => new MatchingSourcesBatchLoader($info->fieldName, [], $source->matchMethod()),
        );

        return $loader->load($user->id);
    }
}
