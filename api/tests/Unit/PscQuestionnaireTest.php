<?php

namespace Tests\Unit;

use App\Exceptions\ExternalServiceException;
use App\Models\User;
use App\Support\PscQuestionnaire;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class PscQuestionnaireTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    // Cache keys for the test user: these must match the keys built in PscQuestionnaire::generateStateToken
    private string $campaignTokenKey;

    private string $stateKey;

    const locale = 'fr';

    const campaign_token = 'test-campaign-token-1234';

    const state_token = 'test-state-token-5678';

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);

        $this->user = User::factory()->create();

        $this->campaignTokenKey = 'psc_questionnaire_campaign_token_'.$this->user->id;
        $this->stateKey = 'psc_questionnaire_state_'.self::locale.'_'.$this->user->id;
    }

    private function fakePsc(int $statusCode): void
    {
        // Mock the request to avoid hitting the real API
        Config::set('psc_questionnaire.api.domain', 'https://test.www2.psc-cfp.gc.ca/qm-mq');
        Config::set('psc_questionnaire.api.token', 'test-token');
        Http::fake([
            '*/api/admin/campaign-tokens' => Http::response(['token' => self::campaign_token, 'expires_at' => now()->addHours(1)], $statusCode),
            '*/api/admin/launch-sessions' => Http::response(['state' => self::state_token, 'expires_at' => now()->addHours(1)], $statusCode),
        ]);
    }

    public function testPscQuestionnaireGenerateCampaignToken()
    {
        $this->fakePsc(201);

        $this->be($this->user, 'api');

        PscQuestionnaire::generateStateToken(self::locale);

        // generateStateToken doesn't return the campaign key, but it should cache it.
        $this->assertSame(self::campaign_token, Cache::get($this->campaignTokenKey));
    }

    public function testPscQuestionnaireGenerateStateToken()
    {
        $this->fakePsc(201);

        $this->be($this->user, 'api');

        $state = PscQuestionnaire::generateStateToken(self::locale);

        $this->assertSame(self::state_token, $state);
    }

    public function testPscQuestionnaireLaunchSessionRequestBody()
    {
        $this->fakePsc(201);

        $this->be($this->user, 'api');

        PscQuestionnaire::generateStateToken(self::locale);

        Http::assertSent(function ($request) {

            if ($request->method() !== 'POST' || ! str_contains($request->url(), '/launch-sessions')) {
                return false;
            }

            $actualBody = $request->data();
            $expectedBody = [
                'campaign_token' => self::campaign_token,
                'external_applicant_id' => $this->user->id,
                'lang' => self::locale,
                'return_url' => config('oauth.post_login_redirect'),
            ];

            $this->assertSame($expectedBody['campaign_token'], $actualBody['campaign_token'], 'Campaign token mismatch');
            $this->assertSame($expectedBody['external_applicant_id'], $actualBody['external_applicant_id'], 'External applicant ID mismatch');
            $this->assertSame($expectedBody['lang'], $actualBody['lang'], 'Lang mismatch');

            $this->assertSame($actualBody['campaign_token'], Cache::get($this->campaignTokenKey));

            return true;
        });
    }

    public function testPscQuestionnaireCacheInvalidatesCampaignToken()
    {
        $this->fakePsc(500);

        $this->be($this->user, 'api');

        Cache::put($this->campaignTokenKey, self::campaign_token);

        $this->expectException(ExternalServiceException::class);

        try {
            PscQuestionnaire::generateStateToken(self::locale);
        } finally {
            $this->assertFalse(Cache::has($this->campaignTokenKey));
            $this->assertFalse(Cache::has($this->stateKey));
        }

    }

    public function testPscQuestionnaireCacheInvalidatesState()
    {
        $this->fakePsc(500);

        $this->be($this->user, 'api');

        Cache::put($this->stateKey, self::state_token);

        $this->expectException(ExternalServiceException::class);

        try {
            PscQuestionnaire::generateStateToken(self::locale);
        } finally {
            $this->assertFalse(Cache::has($this->campaignTokenKey));
            $this->assertFalse(Cache::has($this->stateKey));
        }
    }

    public function testPscQuestionnaireCacheSkipsHttpRequests()
    {
        $this->fakePsc(201);

        $this->be($this->user, 'api');

        Cache::put($this->campaignTokenKey, self::campaign_token);
        Cache::put($this->stateKey, self::state_token);

        $state = PscQuestionnaire::generateStateToken(self::locale);

        Http::assertNotSent(function ($request) {
            return str_contains($request->url(), '/campaign-tokens') || str_contains($request->url(), '/launch-sessions');
        });

        $this->assertSame(self::state_token, $state);
    }
}
