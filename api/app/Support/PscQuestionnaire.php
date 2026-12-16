<?php

namespace App\Support;

use App\Exceptions\ApiDomainNotFoundException;
use App\Exceptions\ApiTokenNotFoundException;
use App\Exceptions\ExternalServiceException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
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
     * Generate state token
     *
     * Generate a user-specific state token for the PSC Questionnaire.
     */
    public static function generateStateToken(string $locale): ?string
    {
        $userId = Auth::guard('api')->id();
        $campaignTokenKey = 'psc_questionnaire_campaign_token_'.$userId;
        $stateKey = 'psc_questionnaire_state_'.$locale.'_'.$userId;
        try {
            $campaignToken = Cache::get($campaignTokenKey);
            if (! $campaignToken) {
                $response = Http::withToken(self::getApiToken())->timeout(10)->post(self::getApiEndpoint().'/api/admin/campaign-tokens', ['body' => true]); // external API requires body.
                assert($response instanceof Response);
                if ($response->created()) {
                    $campaignToken = $response->json('token');
                    // If response doesn't include expires_at, Carbon::parse(null) returns now(), and effectively nothing gets cached 
                    Cache::put($campaignTokenKey, $campaignToken, Carbon::parse($response->json('expires_at')));
                } else {
                    Log::error('Error when trying to generate a state token (campaign-tokens): '.$response->body());
                    throw new ExternalServiceException();
                }
            }
            $state = Cache::get($stateKey);
            if (! $state) {
                $body = [
                    'campaign_token' => $campaignToken,
                    'external_applicant_id' => $userId,
                    'lang' => $locale,
                    'return_url' => config('oauth.post_login_redirect'),
                ];
                $sessionResponse = Http::withToken(self::getApiToken())->timeout(10)->post(self::getApiEndpoint().'/api/admin/launch-sessions', $body);
                assert($sessionResponse instanceof Response);
                if ($sessionResponse->created()) {
                    $state = $sessionResponse->json('state');
                    $expiresAt = $sessionResponse->json('expires_at');
                    Cache::put($stateKey, $state, Carbon::parse($expiresAt));

                } else {
                    Log::error('Error when trying to create a state token (launch-sessions): '.$sessionResponse->body());
                    throw new ExternalServiceException();
                }
            }

            return $state;

        } catch (\Throwable $th) {
            Cache::forget($campaignTokenKey);
            Cache::forget($stateKey);
            Log::error($th->getMessage());
            throw $th;
        }
    }
}
