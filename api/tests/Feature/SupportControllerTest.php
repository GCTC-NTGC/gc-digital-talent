<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class SupportControllerTest extends TestCase
{
    use RefreshDatabase;

    private const SPOOFED_USER_ID = '00000000-0000-0000-0000-000000000000';

    private const AUTHENTICATED_EMAIL = 'authenticated@example.org';

    private User $user;

    private static function ticketInput(array $overrides = []): array
    {
        return array_merge([
            'name' => 'Jane Smith',
            'email' => 'jane@example.com',
            'subject' => 'question',
            'description' => 'Just a question.',
        ], $overrides);
    }

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);

        $this->user = User::factory()->create([
            'email' => self::AUTHENTICATED_EMAIL,
        ]);
    }

    private function fakeFreshdesk(): void
    {
        // Mock the request to avoid hitting the real API
        Config::set('freshdesk.api.endpoint', 'https://test.freshdesk.com/api/v2');
        Config::set('freshdesk.api.key', 'test-key');
        Http::fake([
            '*/contacts?email=*' => Http::response([], 200),
            '*/contacts' => Http::response(['id' => 456], 201),
            '*/tickets' => Http::response(['id' => 123], 201),
        ]);
    }

    #[DataProvider('supportTicketDataProvider')]
    public function testCreateTicketSanitization(array $input, ?array $expectedTicketBody = null, array $cookies = [], bool $authenticated = false)
    {
        // Mock the request to avoid hitting the real API
        $this->fakeFreshdesk();

        $expectedTicketBody ??= Arr::only($input, ['name', 'email', 'description']);

        $caller = $authenticated ? $this->actingAs($this->user, 'api') : $this;

        $response = $caller->withHeaders(['Accept-Language' => 'en'])
            ->withCookies($cookies)
            ->postJson('/api/support/tickets', $input);

        $response->assertStatus(200);

        Http::assertSent(function ($request) use ($expectedTicketBody, $authenticated) {
            if ($request->method() !== 'POST' || ! str_contains($request->url(), '/tickets')) {
                return true;
            }

            $actualBody = $request->data();

            $this->assertEquals($expectedTicketBody['name'], $actualBody['name'], 'Name mismatch');
            $this->assertEquals($expectedTicketBody['email'], $actualBody['email'], 'Email mismatch');
            $this->assertEquals($expectedTicketBody['description'], $actualBody['description'], 'Description mismatch');
            $this->assertEquals(
                $authenticated ? $this->user->id : null,
                $actualBody['unique_external_id'] ?? null,
                'External id mismatch'
            );

            if (isset($expectedTicketBody['custom_fields'])) {
                $this->assertEquals($expectedTicketBody['custom_fields'], $actualBody['custom_fields'], 'Custom fields mismatch');
            }

            return true;
        });
    }

    public static function supportTicketDataProvider(): array
    {
        return [
            'sanitizes_html_and_trims' => [
                'input' => [
                    'name' => '  <b>John Doe</b>  ',
                    'email' => ' testing@domain.com ',
                    'subject' => 'bug',
                    'description' => '<script>alert("xss")</script>I have a bug.',
                ],
                'expectedTicketBody' => [
                    'name' => 'John Doe',
                    'email' => 'testing@domain.com',
                    'description' => 'I have a bug.',
                ],
                'cookies' => [],
            ],
            'handles_user_id_and_agent' => [
                'input' => self::ticketInput(),
            ],
            'anonymous_submitted_user_id_is_ignored' => [
                'input' => self::ticketInput(['user_id' => self::SPOOFED_USER_ID]),
            ],
            'authenticated_user_sets_external_id' => [
                'input' => self::ticketInput(['user_id' => self::SPOOFED_USER_ID]),
                'expectedTicketBody' => null,
                'cookies' => [],
                'authenticated' => true,
            ],
        ];
    }

    #[DataProvider('contactEmailDataProvider')]
    public function testContactLookupEmail(bool $authenticated, string $expectedEmail)
    {
        $this->fakeFreshdesk();

        $caller = $authenticated ? $this->actingAs($this->user, 'api') : $this;

        $caller->withHeaders(['Accept-Language' => 'fr'])
            ->postJson('/api/support/tickets', self::ticketInput())
            ->assertStatus(200);

        Http::assertSent(fn ($request) => $request->method() === 'GET'
            && $request->url() === 'https://test.freshdesk.com/api/v2/contacts?email='.$expectedEmail);
    }

    public static function contactEmailDataProvider(): array
    {
        return [
            'anonymous_uses_submitted_email' => [false, 'jane@example.com'],
            'authenticated_uses_account_email' => [true, self::AUTHENTICATED_EMAIL],
        ];
    }
}
