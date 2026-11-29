<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sar_visual_elements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sar_submission_id')->constrained()->cascadeOnDelete();
            $table->integer('page_number')->default(1);
            $table->string('type', 50); // text, image, table, chart, shape
            $table->json('content'); // text content, image url, table data, etc.
            $table->json('style'); // x, y, width, height, font, color, etc.
            $table->integer('z_index')->default(0);
            $table->timestamps();
        });

        Schema::table('sar_submissions', function (Blueprint $table) {
            $table->boolean('use_visual_editor')->default(false)->after('data');
            $table->json('visual_config')->nullable()->after('use_visual_editor'); // Global config like zoom, grid, etc.
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sar_visual_elements');
        Schema::table('sar_submissions', function (Blueprint $table) {
            $table->dropColumn(['use_visual_editor', 'visual_config']);
        });
    }
};