<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class() extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('pools', function (Blueprint $table) {
            $table->jsonb('position_duration')->nullable()->default(null)->change();
        });

        DB::table('pools')
            ->whereIn('position_duration', [
                json_encode([]),
                json_encode(['en' => '', 'fr' => '']),
            ])
            ->update(['position_duration' => null]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::table('pools')
            ->whereNull('position_duration')
            ->update(['position_duration' => json_encode([])]);

        Schema::table('pools', function (Blueprint $table) {
            $table->jsonb('position_duration')->nullable(false)->default(json_encode([]))->change();
        });
    }
};
