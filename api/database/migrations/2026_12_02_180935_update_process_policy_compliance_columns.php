<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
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
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('pools', function (Blueprint $table) {
            $table->renameColumn('area_of_selection_exclusion_reason', 'area_of_selection_exception_reason');
            $table->renameColumn('specific_staffing_type', 'fixed_length_staffing_type');
            $table->renameColumn('process_intent', 'staffing_intent');
        });
    }
};
