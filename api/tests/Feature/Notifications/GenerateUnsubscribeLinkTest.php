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

    private function expectedLink(User $user, string $locale): string
    {
        return config('app.url').'/'.$locale.'/notifications/unsubscribe?'.http_build_query([
            'user' => $user->id,
            'signature' => UnsubscribeSignature::sign($user->id),
        ]);
    }

    public function testPrintsLinkForUserFoundById(): void
    {
        $user = User::factory()->create(['preferred_lang' => 'en']);

        $this->artisan('notifications:unsubscribe-link', ['user' => $user->id])
            ->expectsOutput($this->expectedLink($user, 'en'))
            ->assertExitCode(Command::SUCCESS);
    }

    public function testPrintsLinkForUserFoundByEmail(): void
    {
        $user = User::factory()->create(['email' => 'unsubscribe-me@example.org', 'preferred_lang' => 'en']);

        $this->artisan('notifications:unsubscribe-link', ['user' => 'unsubscribe-me@example.org'])
            ->expectsOutput($this->expectedLink($user, 'en'))
            ->assertExitCode(Command::SUCCESS);
    }

    public function testPrintsLinkForUserFoundByWorkEmail(): void
    {
        $user = User::factory()->create(['work_email' => 'unsubscribe-me@gc.ca', 'preferred_lang' => 'en']);

        $this->artisan('notifications:unsubscribe-link', ['user' => 'unsubscribe-me@gc.ca'])
            ->expectsOutput($this->expectedLink($user, 'en'))
            ->assertExitCode(Command::SUCCESS);
    }

    public function testUsesPreferredLanguage(): void
    {
        $user = User::factory()->create(['preferred_lang' => 'fr']);

        $this->artisan('notifications:unsubscribe-link', ['user' => $user->id])
            ->expectsOutput($this->expectedLink($user, 'fr'))
            ->assertExitCode(Command::SUCCESS);
    }

    public function testFailsForUnknownUserId(): void
    {
        $this->artisan('notifications:unsubscribe-link', ['user' => '9f1c2b3a-0000-4000-8000-000000000099'])
            ->assertExitCode(Command::FAILURE);
    }

    public function testFailsForUnknownEmail(): void
    {
        $this->artisan('notifications:unsubscribe-link', ['user' => 'nobody@example.org'])
            ->assertExitCode(Command::FAILURE);
    }
}
