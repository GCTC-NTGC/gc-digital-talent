<?php

namespace App\Support;

use App\Exceptions\ApiDomainNotFoundException;
use App\Exceptions\ApiTokenNotFoundException;
use App\Exceptions\ExternalServiceException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Http;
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
     */
    public static function generateUrl(string $locale): ?string
    {
        try {
            $response = Http::withToken(self::getApiToken())->post(self::getApiEndpoint().'/api/admin/campaign-tokens', ['body' => true])->timeout(10); // external API requires body.

            assert($response instanceof Response);

            if ($response->created()) {
                $body = [
                    'campaign_token' => $response->json('token'),
                    'external_applicant_id' => Auth::guard('api')->id(),
                    'lang' => $locale,
                    'return_url' => config('oauth.post_login_redirect'),
                ];
                $sessionResponse = Http::withToken(self::getApiToken())->post(self::getApiEndpoint().'/api/admin/launch-sessions', $body)->timeout(10);

                assert($sessionResponse instanceof Response);

                if ($sessionResponse->created()) {
                    return $sessionResponse->json('state');
                } else {
                    Log::error('Error when trying to create a url (launch-sessions): '.$sessionResponse->body());
                }
            } else {
                Log::error('Error when trying to create a url (campaign-tokens): '.$response->body());
            }

        } catch (\Throwable $th) {
            Log::error($th->getMessage());
            throw $th;
        }
        // we don't recognize an error so don't add a message
        throw new ExternalServiceException();
    }
}
