<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('sar_forms', function (Blueprint $table) {
            $table->text('description')->nullable()->after('form_title');
            $table->string('layout_key', 50)->default('infographic-classic')->after('description');
            $table->json('theme_config')->nullable()->after('layout_key');
            $table->boolean('is_active')->default(true)->after('theme_config');
            $table->boolean('is_default')->default(false)->after('is_active');
        });

        Schema::table('sar_submissions', function (Blueprint $table) {
            $table->json('data')->nullable()->after('file_url');
        });
    }

    public function down(): void
    {
        Schema::table('sar_forms', function (Blueprint $table) {
            $table->dropColumn(['description', 'layout_key', 'theme_config', 'is_active', 'is_default']);
        });

        Schema::table('sar_submissions', function (Blueprint $table) {
            $table->dropColumn('data');
        });
    }
};
