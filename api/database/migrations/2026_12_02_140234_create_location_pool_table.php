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
        Schema::create('location_pool', function (Blueprint $table) {
            $table->uuid('id')->primary()->default(new Expression('gen_random_uuid()'));
            $table->foreignUuid('location_id')
                ->constrained()
                ->onDelete('cascade');
            $table->foreignUuid('pool_id')
                ->constrained()
                ->onDelete('cascade');
            $table->boolean('is_main_office')->nullable()->default(null);
            $table->timestamps();
            $table->unique(['location_id', 'pool_id']);
            $table->unique(['pool_id', 'is_main_office'], 'unique_main_office_per_pool');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('location_pool');
    }
};
