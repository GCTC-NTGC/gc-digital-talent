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
            $table->renameColumn('area_of_selection_exception_reason', 'area_of_selection_exclusion_reason');
            $table->renameColumn('fixed_length_staffing_type', 'specific_staffing_type');
            $table->renameColumn('staffing_intent', 'process_intent');
            $table->renameColumn('territory_agreements', 'land_claim_agreements');
            $table->jsonb('position_duration')->default(json_encode([]))->change();
        });

        DB::statement("ALTER TABLE pools
            ALTER COLUMN area_of_selection_exclusion_reason
            TYPE varchar(255)
            USING area_of_selection_exclusion_reason #>> '{}'");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement('ALTER TABLE pools
            ALTER COLUMN area_of_selection_exclusion_reason
            TYPE jsonb
            USING to_jsonb(area_of_selection_exclusion_reason)');

        Schema::table('pools', function (Blueprint $table) {
            $table->renameColumn('area_of_selection_exclusion_reason', 'area_of_selection_exception_reason');
            $table->renameColumn('specific_staffing_type', 'fixed_length_staffing_type');
            $table->renameColumn('process_intent', 'staffing_intent');
            $table->renameColumn('land_claim_agreements', 'territory_agreements');
            $table->jsonb('position_duration')->default(json_encode(['en' => '', 'fr' => '']))->change();
        });
    }
};
