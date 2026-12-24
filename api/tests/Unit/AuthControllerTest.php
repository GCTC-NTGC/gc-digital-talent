<?php

namespace Tests\Unit;

use App\Models\Role;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

use function PHPUnit\Framework\assertNotNull;
use function PHPUnit\Framework\assertSame;

class AuthControllerTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
    }

    public function testLoginSendsPkceChallengeAndStoresVerifier()
    {
        $response = $this->call('GET', '/login');

        $location = $response->headers->get('Location');
        parse_str(parse_url($location, PHP_URL_QUERY), $query);

        $this->assertSame('S256', $query['code_challenge_method']);
        $this->assertNotEmpty($query['code_challenge']);

        $codeVerifier = $this->app['session']->get('code_verifier');
        $this->assertNotEmpty($codeVerifier);
        $this->assertSame($query['code_challenge'], rtrim(strtr(base64_encode(hash('sha256', $codeVerifier, true)), '+/', '-_'), '='));
    }

    public function testLoginStoresDevServerInSessionInLocalEnvironment()
    {
        $this->app['env'] = 'local';

        $this->call('GET', '/login', ['devServer' => '1']);

        $this->assertSame('1', $this->app['session']->get('devServer'));
    }

    public function testLoginDiscardsDevServerOutsideLocalEnvironment()
    {
        $this->app['env'] = 'production';

        $this->call('GET', '/login', ['devServer' => '1']);

        $this->assertNull($this->app['session']->get('devServer'));
    }

    public function testAuthCallbackSendsCodeVerifierToTokenEndpoint()
    {
        $this->seed(RolePermissionSeeder::class);

        // id_token generated at jwt.io with payload:
        // {"sub":"1234567890","nonce":"abc","state":"abc","iat":1516239022}
        Http::fakeSequence()
            ->push([
                'id_token' => 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibm9uY2UiOiJhYmMiLCJzdGF0ZSI6ImFiYyIsImlhdCI6MTUxNjIzOTAyMn0.p4GMaQjmIcUAxjAZ7Y51C1q1mu5sVXJLdX1zybt4jFc',
            ], 200)
            ->whenEmpty(Http::response());

        $this->withSession([
            'state' => 'abc',
            'nonce' => 'abc',
            'code_verifier' => 'test-verifier',
        ])->call('GET', '/auth-callback', [
            'state' => 'abc',
            'nonce' => 'abc',
            'code' => 'code',
        ]);

        Http::assertSent(function ($request) {
            return $request['code_verifier'] === 'test-verifier';
        });
    }

    public function testNewUserCreationOnLogin()
    {
        $this->seed(RolePermissionSeeder::class);

        // starting with zero users
        assertSame(0, count(User::all()));

        // JWT payload
        // {
        //     "sub": "1234567890",
        //     "nonce": "abc",
        //     "state": "abc",
        //     "iat": 1516239022
        //   }
        Http::fakeSequence()
            ->push([
                'id_token' => 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibm9uY2UiOiJhYmMiLCJzdGF0ZSI6ImFiYyIsImlhdCI6MTUxNjIzOTAyMn0.p4GMaQjmIcUAxjAZ7Y51C1q1mu5sVXJLdX1zybt4jFc',
            ], 200)
            ->whenEmpty(Http::response());

        $response = $this->withSession([
            'state' => 'abc',
            'nonce' => 'abc',
        ])->call('GET', '/auth-callback', [
            'state' => 'abc',
            'nonce' => 'abc',
            'code' => 'code',
        ]);

        // ensure a user was created bringing the count up to one, with the expected sub per payload above and last sign in set
        assertSame(1, count(User::all()));
        $newUser = User::where('sub', '1234567890')->sole();
        $this->assertModelExists($newUser);
        assertNotNull($newUser->last_sign_in_at);

        $response = $this->withSession([
            'state' => 'abc',
            'nonce' => 'abc',
        ])->call('GET', '/auth-callback', [
            'state' => 'abc',
            'nonce' => 'abc',
            'code' => 'code',
        ]);

        // ensure no users were created from the second request and the users stayed constant
        assertSame(1, count(User::all()));
        $newUser = User::where('sub', '1234567890')->sole();
        $this->assertModelExists($newUser);
        assertNotNull($newUser->last_sign_in_at);

        // assert new user has expected roles
        $expectedRoleNames = [
            Role::where('name', 'base_user')->sole()->name,
        ];
        $actualRoleNames = $newUser->roles->map(function ($role) {
            return $role->name;
        })->toArray();
        $this->assertEqualsCanonicalizing($actualRoleNames, $expectedRoleNames);
    }

    public function testIdTokenClaimsAreSavedToUser()
    {
        $this->seed(RolePermissionSeeder::class);

        // JWT payload with claims
        // {
        //   "sub": "9876543210",
        //   "nonce": "xyz",
        //   "state": "xyz",
        //   "given_name": "John",
        //   "family_name": "Doe",
        //   "email": "john.doe@gc.ca",
        //   "phone_number": "+1234567890",
        //   "locale": "fr-CA",
        //   "iat": 1516239022
        // }
        Http::fakeSequence()
            ->push([
                'id_token' => 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI5ODc2NTQzMjEwIiwibm9uY2UiOiJ4eXoiLCJzdGF0ZSI6Inh5eiIsImdpdmVuX25hbWUiOiJKb2huIiwiZmFtaWx5X25hbWUiOiJEb2UiLCJlbWFpbCI6ImpvaG4uZG9lQGdjLmNhIiwicGhvbmVfbnVtYmVyIjoiKzEyMzQ1Njc4OTAiLCJsb2NhbGUiOiJmci1DQSIsImlhdCI6MTUxNjIzOTAyMn0.3wKk9QwKk9QwKk9QwKk9QwKk9QwKk9QwKk9QwKk9QwKk9QwKk9QwKk9QwKk9QwKk9QwKk9QwKk9QwKk9Qw',
            ], 200)
            ->whenEmpty(Http::response());

        $response = $this->withSession([
            'state' => 'xyz',
            'nonce' => 'xyz',
        ])->call('GET', '/auth-callback', [
            'state' => 'xyz',
            'nonce' => 'xyz',
            'code' => 'code',
        ]);

        $user = User::where('sub', '9876543210')->sole();
        $this->assertModelExists($user);
        $this->assertSame('John', $user->first_name);
        $this->assertSame('Doe', $user->last_name);
        $this->assertSame('john.doe@gc.ca', $user->email);
        $this->assertSame('+1234567890', $user->telephone);
        $this->assertSame('FR', $user->preferred_lang); // returned as Language::FR->name
    }

    public function testExistingUserEmailIsUpdatedOnLogin()
    {
        $this->seed(RolePermissionSeeder::class);

        // Create an existing user with the same email but different sub
        $existingUser = User::factory()->create([
            'sub' => 'oldsub',
            'email' => 'duplicate@gc.ca',
            'work_email' => 'duplicate@gc.ca',
        ]);

        // JWT payload with duplicate email
        // {
        //   "sub": "newsub",
        //   "nonce": "dup",
        //   "state": "dup",
        //   "email": "duplicate@gc.ca"
        // }
        Http::fakeSequence()
            ->push([
                'id_token' => 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJuZXdzdWIiLCJub25jZSI6ImR1cCIsInN0YXRlIjoiZHVwIiwiZW1haWwiOiJkdXBsaWNhdGVAZ2MuY2EiLCJpYXQiOjE1MTYyMzkwMjJ9.3wKk9QwKk9QwKk9QwKk9QwKk9QwKk9QwKk9QwKk9QwKk9QwKk9QwKk9QwKk9QwKk9QwKk9QwKk9QwKk9Qw',
            ], 200)
            ->whenEmpty(Http::response());

        $response = $this->withSession([
            'state' => 'dup',
            'nonce' => 'dup',
        ])->call('GET', '/auth-callback', [
            'state' => 'dup',
            'nonce' => 'dup',
            'code' => 'code',
        ]);

        // The existing user's email should be backed up
        $existingUser->refresh();
        $this->assertNull($existingUser->email);
        $this->assertNull($existingUser->work_email);
        $this->assertSame('duplicate@gc.ca', $existingUser->email_backup);
        $this->assertSame('duplicate@gc.ca', $existingUser->work_email_backup);

        // The new user should have the duplicate email
        $newUser = User::where('sub', 'newsub')->sole();
        $this->assertSame('duplicate@gc.ca', $newUser->email);
        $this->assertSame('duplicate@gc.ca', $newUser->work_email);
    }

    public function testExistingUserEmailIsTakenCaseInsensitively()
    {
        $this->seed(RolePermissionSeeder::class);

        $existingUser = User::factory()->create([
            'sub' => 'oldsub',
            'email' => 'Duplicate@GC.ca',
            'work_email' => 'DUPLICATE@gc.ca',
        ]);

        $this->loginWithIdTokenClaims([
            'sub' => 'newsub',
            'nonce' => 'dup',
            'state' => 'dup',
            'email' => 'duplicate@gc.ca',
        ]);

        // The existing user's email should be backed up with its original casing
        $existingUser->refresh();
        $this->assertNull($existingUser->email);
        $this->assertNull($existingUser->work_email);
        $this->assertSame('Duplicate@GC.ca', $existingUser->email_backup);
        $this->assertSame('DUPLICATE@gc.ca', $existingUser->work_email_backup);

        // The new user should have the incoming email
        $newUser = User::where('sub', 'newsub')->sole();
        $this->assertSame('duplicate@gc.ca', $newUser->email);
        $this->assertSame('duplicate@gc.ca', $newUser->work_email);
    }

    public function testEmailWithLikeWildcardsDoesNotTakeSimilarEmail()
    {
        $this->seed(RolePermissionSeeder::class);

        // "_" would match any single character in a LIKE pattern
        $existingUser = User::factory()->create([
            'sub' => 'oldsub',
            'email' => 'axb@gc.ca',
            'work_email' => 'axb@gc.ca',
        ]);

        $this->loginWithIdTokenClaims([
            'sub' => 'newsub',
            'nonce' => 'dup',
            'state' => 'dup',
            'email' => 'a_b@gc.ca',
        ]);

        // The existing user's email should be untouched
        $existingUser->refresh();
        $this->assertSame('axb@gc.ca', $existingUser->email);
        $this->assertSame('axb@gc.ca', $existingUser->work_email);
        $this->assertNull($existingUser->email_backup);
        $this->assertNull($existingUser->work_email_backup);

        // The new user should still get the incoming email
        $newUser = User::where('sub', 'newsub')->sole();
        $this->assertSame('a_b@gc.ca', $newUser->email);
        $this->assertSame('a_b@gc.ca', $newUser->work_email);
    }

    public function testMismatchedSessionStateRedirectsToLoggedOutWithoutError()
    {
        Http::fake();

        $response = $this->withSession([
            'state' => 'original-state',
            'nonce' => 'original-nonce',
        ])->call('GET', '/auth-callback', [
            'state' => 'different-state',
            'nonce' => 'original-nonce',
            'code' => 'code',
        ]);

        $response->assertRedirect();
        $this->assertStringContainsString('reason=invalid-session', $response->headers->get('Location'));
        Http::assertNothingSent();
        assertSame(0, count(User::all()));
    }

    public function testMissingSessionStateRedirectsToLoggedOutWithoutError()
    {
        Http::fake();

        // no 'state' or 'nonce' put into the session, simulating an expired
        // or already-consumed session (eg. from a repeat callback request)
        $response = $this->withSession([])->call('GET', '/auth-callback', [
            'state' => 'some-state',
            'nonce' => 'some-nonce',
            'code' => 'code',
        ]);

        $response->assertRedirect();
        $this->assertStringContainsString('reason=invalid-session', $response->headers->get('Location'));
        Http::assertNothingSent();
    }

    public function testAuthCallbackRedirectsToRelativeFromPath()
    {
        $this->seed(RolePermissionSeeder::class);
        config([
            'app.url' => 'https://talent.example.ca',
            'oauth.post_login_redirect' => 'https://talent.example.ca/dashboard',
        ]);
        User::factory()->create(['sub' => 'existing-sub']);

        $response = $this->loginWithIdTokenClaims([
            'sub' => 'existing-sub',
            'nonce' => 'abc',
            'state' => 'abc',
        ], ['from' => '/applications']);

        $this->assertStringStartsWith('https://talent.example.ca/applications?', $response->headers->get('Location'));
    }

    public function testAuthCallbackRejectsProtocolRelativeFromPath()
    {
        $this->seed(RolePermissionSeeder::class);
        config([
            'app.url' => 'https://talent.example.ca',
            'oauth.post_login_redirect' => 'https://talent.example.ca/dashboard',
        ]);
        User::factory()->create(['sub' => 'existing-sub']);

        $response = $this->loginWithIdTokenClaims([
            'sub' => 'existing-sub',
            'nonce' => 'abc',
            'state' => 'abc',
        ], ['from' => '//evil.example.com']);

        $location = $response->headers->get('Location');
        $this->assertStringStartsWith('https://talent.example.ca/dashboard?', $location);
        $this->assertStringNotContainsString('evil.example.com', $location);
    }

    public function testAuthCallbackRejectsBackslashProtocolRelativeFromPath()
    {
        $this->seed(RolePermissionSeeder::class);
        config([
            'app.url' => 'https://talent.example.ca',
            'oauth.post_login_redirect' => 'https://talent.example.ca/dashboard',
        ]);
        User::factory()->create(['sub' => 'existing-sub']);

        $response = $this->loginWithIdTokenClaims([
            'sub' => 'existing-sub',
            'nonce' => 'abc',
            'state' => 'abc',
        ], ['from' => '/\\evil.example.com']);

        $location = $response->headers->get('Location');
        $this->assertStringStartsWith('https://talent.example.ca/dashboard?', $location);
        $this->assertStringNotContainsString('evil.example.com', $location);
    }

    public function testAuthCallbackRejectsProtocolRelativeFromPathForNewUser()
    {
        $this->seed(RolePermissionSeeder::class);
        config([
            'oauth.post_login_registration_redirect' => 'https://talent.example.ca/getting-started',
        ]);

        $response = $this->loginWithIdTokenClaims([
            'sub' => 'brand-new-sub',
            'nonce' => 'abc',
            'state' => 'abc',
        ], ['from' => '//evil.example.com']);

        $location = $response->headers->get('Location');
        $this->assertStringStartsWith('https://talent.example.ca/getting-started?', $location);
        $this->assertStringNotContainsString('evil.example.com', $location);
    }

    public function testRefreshAcceptsTokenViaPostBody()
    {
        Http::fake([
            '*' => Http::response(['access_token' => 'new-access-token', 'refresh_token' => 'new-refresh-token'], 200),
        ]);

        $response = $this->postJson('/refresh', ['refresh_token' => 'old-refresh-token']);

        $response->assertStatus(200);
        $response->assertJson(['access_token' => 'new-access-token', 'refresh_token' => 'new-refresh-token']);

        Http::assertSent(function ($request) {
            return $request['grant_type'] === 'refresh_token' && $request['refresh_token'] === 'old-refresh-token';
        });
    }

    public function testRefreshRejectsGetMethod()
    {
        Http::fake();

        $response = $this->call('GET', '/refresh', ['refresh_token' => 'old-refresh-token']);

        $response->assertStatus(405);
        Http::assertNothingSent();
    }

    public function testRefreshIgnoresTokenPassedAsQueryParamOnPost()
    {
        Http::fake();

        $response = $this->post('/refresh?refresh_token=old-refresh-token');

        $response->assertStatus(400);
        Http::assertNothingSent();
    }

    public function testRefreshFailsWhenTokenIsMissing()
    {
        Http::fake();

        $response = $this->postJson('/refresh', []);

        $response->assertStatus(400);
        Http::assertNothingSent();
    }

    public function testRefreshFailsWhenTokenIsEmptyString()
    {
        Http::fake();

        $response = $this->postJson('/refresh', ['refresh_token' => '']);

        $response->assertStatus(400);
        Http::assertNothingSent();
    }

    public function testRefreshFailsWhenUpstreamRejectsInvalidToken()
    {
        Http::fake([
            '*' => Http::response(['error' => 'invalid_grant'], 400),
        ]);

        $response = $this->postJson('/refresh', ['refresh_token' => 'not-a-real-token']);

        $response->assertStatus(400);
    }

    public function testRefreshIssuesTestTokenViaPostBodySub()
    {
        config([
            'testing.token_enabled' => true,
            'testing.endpoint_secret' => 'test-secret',
            'testing.jwt_secret' => base64_encode(random_bytes(32)),
            'app.vertical' => 'local',
        ]);

        $this->seed(RolePermissionSeeder::class);
        $user = User::factory()->create(['sub' => 'test-token-sub']);

        $response = $this->postJson('/refresh', ['sub' => $user->sub], [
            'X-Testing-Secret' => 'test-secret',
        ]);

        $response->assertStatus(200);
        $response->assertJsonStructure(['access_token', 'refresh_token', 'id_token']);
    }

    public function testRefreshTestTokenIgnoresSubPassedAsQueryParam()
    {
        config([
            'testing.token_enabled' => true,
            'testing.endpoint_secret' => 'test-secret',
            'testing.jwt_secret' => base64_encode(random_bytes(32)),
            'app.vertical' => 'local',
        ]);

        $this->seed(RolePermissionSeeder::class);
        $user = User::factory()->create(['sub' => 'test-token-sub-2']);

        $response = $this->postJson('/refresh?sub='.$user->sub, [], [
            'X-Testing-Secret' => 'test-secret',
        ]);

        $response->assertStatus(422);
    }

    /**
     * Run the auth callback with an unsigned id_token built from the given claims.
     * The callback does not verify the token signature.
     */
    private function loginWithIdTokenClaims(array $claims, array $session = [])
    {
        $encode = fn (array $data) => rtrim(strtr(base64_encode(json_encode($data)), '+/', '-_'), '=');
        $idToken = $encode(['alg' => 'HS256', 'typ' => 'JWT']).'.'.$encode($claims).'.'.base64_encode('signature');

        Http::fakeSequence()
            ->push(['id_token' => $idToken], 200)
            ->whenEmpty(Http::response());

        return $this->withSession(array_merge([
            'state' => $claims['state'],
            'nonce' => $claims['nonce'],
        ], $session))->call('GET', '/auth-callback', [
            'state' => $claims['state'],
            'nonce' => $claims['nonce'],
            'code' => 'code',
        ]);
    }
}
