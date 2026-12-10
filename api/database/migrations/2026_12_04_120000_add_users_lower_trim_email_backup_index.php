<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class() extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // serves UserBuilder::whereIsPossibleMigrationTarget, which matches on this exact expression
        DB::statement('CREATE INDEX users_lower_trim_email_backup_index ON users (lower(trim(email_backup))) WHERE email_backup IS NOT NULL');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement('DROP INDEX IF EXISTS users_lower_trim_email_backup_index');
    }
};
