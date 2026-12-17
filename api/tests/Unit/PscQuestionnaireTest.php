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

    const locale = 'fr';

    const campaign_token = '';

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);

        $this->user = User::factory()->create();
    }

    private function fakePsc(int $statusCode): void
    {
        // Mock the request to avoid hitting the real API
        Config::set('psc_questionnaire.api.domain', 'https://test.www2.psc-cfp.gc.ca/qm-mq');
        Config::set('psc_questionnaire.api.token', 'test-token');
        Http::fake([
            '*/api/admin/campaign-tokens' => Http::response(['token' => self::campaign_token, 'expires_at' => now()->addHours(1)], $statusCode),
            '*/api/admin/launch-sessions' => Http::response(['state' => '', 'expires_at' => now()->addHours(1)], $statusCode),
        ]);
    }

    public function testPscQuestionnaireGenerateCampaignToken()
    {
        $this->fakePsc(201);

        $this->be($this->user, 'api');

        PscQuestionnaire::generateStateToken(self::locale);

        $this->assertEquals(self::campaign_token, Cache::get('psc_questionnaire_campaign_token_'.$this->user->id));
    }

    public function testPscQuestionnaireGenerateStateToken()
    {
        $this->fakePsc(201);

        $this->be($this->user, 'api');

        $state = PscQuestionnaire::generateStateToken(self::locale);

        Http::assertSent(function ($request) {

            if ($request->method() !== 'POST' || ! str_contains($request->url(), '/launch-sessions')) {
                return true;
            }

            $actualBody = $request->data();
            $expectedBody = [
                'campaign_token' => self::campaign_token,
                'external_applicant_id' => $this->user->id,
                'lang' => self::locale,
                'return_url' => config('oauth.post_login_redirect'),
            ];

            $this->assertEquals($expectedBody['campaign_token'], $actualBody['campaign_token'], 'Campaign token mismatch');
            $this->assertEquals($expectedBody['external_applicant_id'], $actualBody['external_applicant_id'], 'External applicant ID mismatch');
            $this->assertEquals($expectedBody['lang'], $actualBody['lang'], 'Lang mismatch');

            $this->assertEquals($actualBody['campaign_token'], Cache::get('psc_questionnaire_campaign_token_'.$this->user->id));
        });

        $this->assertEquals($state, Cache::get('psc_questionnaire_state_'.self::locale.'_'.$this->user->id));
    }

    public function testPscQuestionnaireCacheInvalidatesCampaignToken()
    {
        $this->fakePsc(500);

        $this->be($this->user, 'api');

        Cache::put('psc_questionnaire_campaign_token_'.$this->user->id, 'invalid-token');

        $this->expectException(ExternalServiceException::class);

        try {
            PscQuestionnaire::generateStateToken(self::locale);
        } finally {
            $this->assertFalse(Cache::has('psc_questionnaire_campaign_token_'.$this->user->id));
            $this->assertFalse(Cache::has('psc_questionnaire_state_'.self::locale.'_'.$this->user->id));
        }

    }

    public function testPscQuestionnaireCacheInvalidatesState()
    {
        $this->fakePsc(500);

        $this->be($this->user, 'api');

        Cache::put('psc_questionnaire_state_'.$this->user->id, 'invalid-state');

        $this->expectException(ExternalServiceException::class);

        try {
            PscQuestionnaire::generateStateToken(self::locale);
        } finally {
            $this->assertFalse(Cache::has('psc_questionnaire_campaign_token_'.$this->user->id));
            $this->assertFalse(Cache::has('psc_questionnaire_state_'.self::locale.'_'.$this->user->id));
        }
    }
}
