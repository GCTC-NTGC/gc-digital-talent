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

        // Only check public (/graphql) requests. Admin requests come from staff, and some admin pages
        // need these query shapes (e.g. PoolCandidateSnapshot). Background jobs such as subscription
        // broadcasts re-run queries that were already checked.
        $isProtectedRequest = Request::instance()->attributes->get('isProtectedRequest');
        $isNotRoutedRequest = is_null(Route::current());

        if (! $isProtectedRequest && ! $isNotRoutedRequest) {
            $rules[NoListCycles::class] = new NoListCycles();
            $rules[MaxFieldAliases::class] = new MaxFieldAliases();
        }

        return $rules;
    }
}
