<?php

namespace Tests\Feature\Notifications;

use App\Models\User;
use App\Support\Signature;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Console\Command;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GenerateUnsubscribeUserLinkTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);
    }

    private function expectedLink(string $userId, string $locale): string
    {
        return config('app.url').'/'.$locale.'/notifications/unsubscribe?'.http_build_query([
            'userId' => $userId,
            'signature' => Signature::signUnsubscribeUser($userId),
        ]);
    }

    public function testPrintsLinkForUser(): void
    {
        $user = User::factory()->create(['preferred_lang' => 'en']);

        $this->artisan('notifications:unsubscribe-user-link', ['userId' => $user->id])
            ->expectsOutput($this->expectedLink($user->id, 'en'))
            ->assertExitCode(Command::SUCCESS);
    }

    public function testNormalizesUserIdInLink(): void
    {
        $user = User::factory()->create(['preferred_lang' => 'en']);

        $this->artisan('notifications:unsubscribe-user-link', ['userId' => ' '.strtoupper($user->id).' '])
            ->expectsOutput($this->expectedLink($user->id, 'en'))
            ->assertExitCode(Command::SUCCESS);
    }

    public function testUsesPreferredLanguage(): void
    {
        $user = User::factory()->create(['preferred_lang' => 'fr']);

        $this->artisan('notifications:unsubscribe-user-link', ['userId' => $user->id])
            ->expectsOutput($this->expectedLink($user->id, 'fr'))
            ->assertExitCode(Command::SUCCESS);
    }

    public function testFailsForUnknownUser(): void
    {
        $this->artisan('notifications:unsubscribe-user-link', ['userId' => '00000000-0000-4000-8000-000000000000'])
            ->assertExitCode(Command::FAILURE);
    }

    public function testFailsForInvalidUserId(): void
    {
        $this->artisan('notifications:unsubscribe-user-link', ['userId' => 'not-a-uuid'])
            ->assertExitCode(Command::FAILURE);
    }
}
