<?php

namespace Tests\Feature\Notifications;

use App\Models\User;
use App\Support\UnsubscribeSignature;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Console\Command;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GenerateUnsubscribeLinkTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);
    }

    private function expectedLink(string $email, string $locale): string
    {
        return config('app.url').'/'.$locale.'/notifications/unsubscribe?'.http_build_query([
            'email' => $email,
            'signature' => UnsubscribeSignature::sign($email),
        ]);
    }

    public function testPrintsLinkForContactEmail(): void
    {
        User::factory()->create(['email' => 'unsubscribe-me@example.org', 'preferred_lang' => 'en']);

        $this->artisan('notifications:unsubscribe-link', ['email' => 'unsubscribe-me@example.org'])
            ->expectsOutput($this->expectedLink('unsubscribe-me@example.org', 'en'))
            ->assertExitCode(Command::SUCCESS);
    }

    public function testPrintsLinkForWorkEmail(): void
    {
        User::factory()->create(['work_email' => 'unsubscribe-me@gc.ca', 'preferred_lang' => 'en']);

        $this->artisan('notifications:unsubscribe-link', ['email' => 'unsubscribe-me@gc.ca'])
            ->expectsOutput($this->expectedLink('unsubscribe-me@gc.ca', 'en'))
            ->assertExitCode(Command::SUCCESS);
    }

    public function testNormalizesEmailInLink(): void
    {
        User::factory()->create(['email' => 'Unsubscribe-Me@Example.org', 'preferred_lang' => 'en']);

        $this->artisan('notifications:unsubscribe-link', ['email' => ' UNSUBSCRIBE-ME@example.org '])
            ->expectsOutput($this->expectedLink('unsubscribe-me@example.org', 'en'))
            ->assertExitCode(Command::SUCCESS);
    }

    public function testUsesPreferredLanguage(): void
    {
        User::factory()->create(['email' => 'unsubscribe-me@example.org', 'preferred_lang' => 'fr']);

        $this->artisan('notifications:unsubscribe-link', ['email' => 'unsubscribe-me@example.org'])
            ->expectsOutput($this->expectedLink('unsubscribe-me@example.org', 'fr'))
            ->assertExitCode(Command::SUCCESS);
    }

    public function testFailsForUnknownEmail(): void
    {
        $this->artisan('notifications:unsubscribe-link', ['email' => 'nobody@example.org'])
            ->assertExitCode(Command::FAILURE);
    }
}
