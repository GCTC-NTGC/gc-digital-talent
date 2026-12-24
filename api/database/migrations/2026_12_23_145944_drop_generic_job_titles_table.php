<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Query\Expression;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class() extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::dropIfExists('generic_job_title_user');
        Schema::dropIfExists('generic_job_titles');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::create('generic_job_titles', function (Blueprint $table) {
            $table->uuid('id')->primary()->default(new Expression('public.gen_random_uuid()'));
            $table->timestamps();
            $table->softDeletes();
            $table->string('key')->unique();
            $table->jsonb('name')->default('{"en": "", "fr": ""}');
            $table->foreignUuid('classification_id')
                ->constrained();
        });

        Schema::create('generic_job_title_user', function (Blueprint $table) {
            $table->uuid('id')->primary()->default(new Expression('public.gen_random_uuid()'));
            $table->timestamps();
            $table->softDeletes();
            $table->foreignUuid('generic_job_title_id')
                ->constrained();
            $table->foreignUuid('user_id')
                ->constrained()
                ->onDelete('cascade');
            $table->unique(['generic_job_title_id', 'user_id'], 'generic_job_title_user_unique');
        });
    }
};
