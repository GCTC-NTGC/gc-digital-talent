<?php

namespace App\Console\Commands;

use App\Models\JobPosterArchive;
use App\Support\Sanitizer;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Arr;
use Illuminate\Support\Str;

#[Signature('app:repair-job-html {--dry-run}')]
#[Description('Sanitize stored job advertisements whose tags were escaped.')]
class RepairJobHtml extends Command
{
    private const ESCAPED_TEXT = '/[^\s<>][^<>]*&lt;[^<>]*[^\s<>]/';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $count = 0;

        foreach (JobPosterArchive::lazyById(200) as $archive) {
            $stored = Arr::only($archive->html, ['en', 'fr']);
            $sanitized = collect($stored)->map(fn ($html) => $this->sanitizeTags($html))->all();

            if ($sanitized === $stored) {
                continue;
            }

            $count++;
            $this->line('pool '.$archive->pool_id.', archive '.$archive->id);

            if (! $this->option('dry-run')) {
                $archive->update(['html' => $sanitized]);
            }
        }

        $this->info($count.' archives have escaped tags');

        return Command::SUCCESS;
    }

    private function sanitizeTags(string $html): string
    {
        return Str::of($html)
            ->replaceMatches(self::ESCAPED_TEXT, fn ($text) => Sanitizer::html($text[0]))
            ->toString();
    }
}
