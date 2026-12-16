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
        // Postgres doesn't index foreign keys, and the nightly job alert command loads alerts, filters and their
        // departments and classifications through these columns
        Schema::table('job_alerts', function (Blueprint $table) {
            $table->index('user_id');
        });
        Schema::table('job_alert_filters', function (Blueprint $table) {
            $table->index('job_alert_id');
        });
        Schema::table('department_job_alert_filter', function (Blueprint $table) {
            $table->index('job_alert_filter_id');
        });
        Schema::table('classification_job_alert_filter', function (Blueprint $table) {
            $table->index('job_alert_filter_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('job_alerts', function (Blueprint $table) {
            $table->dropIndex(['user_id']);
        });
        Schema::table('job_alert_filters', function (Blueprint $table) {
            $table->dropIndex(['job_alert_id']);
        });
        Schema::table('department_job_alert_filter', function (Blueprint $table) {
            $table->dropIndex(['job_alert_filter_id']);
        });
        Schema::table('classification_job_alert_filter', function (Blueprint $table) {
            $table->dropIndex(['job_alert_filter_id']);
        });
    }
};
