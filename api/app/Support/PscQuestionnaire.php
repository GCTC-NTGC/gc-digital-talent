<?php

namespace App\Support;

use App\Exceptions\ApiDomainNotFoundException;
use App\Exceptions\ApiTokenNotFoundException;
use App\Exceptions\ExternalServiceException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;

/**
 * PscQuestionnaire
 *
 * Client for interaction with the PSC Questionnaire API
 */
class PscQuestionnaire
{
    public static $DEFAULT_LANGUAGE = 'en';

    // error-checked way to get the API domain
    public static function getApiEndpoint(): string
    {
        $apiDomain = config('psc_questionnaire.api.domain');
        if (empty($apiDomain)) {
            throw new ApiDomainNotFoundException('Missing PSC Questionnaire API domain');
        }

        return $apiDomain;
    }

    // error-checked way to get the API token
    protected static function getApiToken(): string
    {
        $apiToken = config('psc_questionnaire.api.token');
        if (empty($apiToken)) {
            throw new ApiTokenNotFoundException('Missing PSC Questionnaire API token');
        }

        return $apiToken;
    }

    /**
     * Generate URL
     *
     * Generate a user-specific URL for the PSC Questionnaire.
     *
     */
    public static function generateUrl(string $locale): ?string
    {
        $response = Http::withToken(self::getApiToken())->post(self::getApiEndpoint().'/api/admin/campaign-tokens', ['body' => true]); // external API requires body.

        assert($response instanceof Response);

        if ($response->created()) {
            $body = [
                'campaign_token' => $response->json('token'),
                'external_application_id' => Auth::guard('api')->id(),
                'lang' => $locale,
                'return_url' => '', // TODO: decide on a URL to send user back to.
            ];
            $sessionResponse = Http::withToken(self::getApiToken())->post(self::getApiEndpoint().'/api/admin/launch-sessions', $body);
            return $sessionResponse->json("state");
        }

        // we don't recognize an error so don't add a message
        Log::error('Error when trying to create a url: '.$response->body());
        throw new ExternalServiceException();
    }

}
