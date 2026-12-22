<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Laragraph\Utils\RequestParser;

/**
 * Limits how many GraphQL operations one request can send as a batch (a list of queries).
 * Each operation is checked on its own, so many small ones could add up to more work than one query is allowed.
 */
class LimitBatchedOperations
{
    // Our own clients never batch, so this only limits other callers.
    public const MAX_OPERATIONS = 5;

    public function __construct(private RequestParser $requestParser) {}

    /**
     * @return mixed Any kind of response
     */
    public function handle(Request $request, Closure $next)
    {
        // Skip admin requests, as the query rules in ValidationRulesProvider do.
        if ($request->attributes->get('isProtectedRequest')) {
            return $next($request);
        }

        // The same parser Lighthouse uses, so batches sent as file uploads are counted too.
        $operations = $this->requestParser->parseRequest($request);

        if (is_array($operations) && count($operations) > self::MAX_OPERATIONS) {
            return response()->json([
                'errors' => [['message' => 'A batch cannot contain more than '.self::MAX_OPERATIONS.' operations.']],
            ], 400);
        }

        return $next($request);
    }
}
