<?php

namespace App\GraphQL\ValidationRules;

use Illuminate\Support\Facades\Request;
use Illuminate\Support\Facades\Route;
use Nuwave\Lighthouse\Execution\CacheableValidationRulesProvider;

class ValidationRulesProvider extends CacheableValidationRulesProvider
{
    /**
     * These rules are checked on every request (not cached), so they can depend on the endpoint.
     */
    public function validationRules(): ?array
    {
        $rules = parent::validationRules();

        // Only check public (/graphql) requests. Admin pages need these loops (e.g. PoolCandidateSnapshot)
        // background jobs such as subscription broadcasts re-run queries that were already checked.
        $isProtectedRequest = Request::instance()->attributes->get('isProtectedRequest');
        $isNotRoutedRequest = is_null(Route::current());

        if (! $isProtectedRequest && ! $isNotRoutedRequest) {
            $rules[NoListCycles::class] = new NoListCycles();
        }

        return $rules;
    }
}
