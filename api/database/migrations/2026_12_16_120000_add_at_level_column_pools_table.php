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
            $table->boolean('at_level')->default(false);
        });

        // migrate to true when selection limitation includes "at level"
        DB::table('pools')
            ->whereJsonContains('selection_limitations', 'AT_LEVEL_ONLY')
            ->update(['at_level' => true]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('pools', function (Blueprint $table) {
            $table->dropColumn('at_level');
        });
    }
};
