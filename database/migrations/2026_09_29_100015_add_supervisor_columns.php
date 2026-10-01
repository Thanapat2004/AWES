<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('teachers', function (Blueprint $table) {
            $table->string('administrative_title')->nullable()->after('academic_standing');
            $table->boolean('is_department_head')->default(false)->after('department');
        });

        Schema::table('teacher_evaluations', function (Blueprint $table) {
            $table->timestamp('submitted_at')->nullable()->after('status');
            $table->timestamp('reviewed_at')->nullable()->after('submitted_at');
            $table->text('returned_reason')->nullable()->after('reviewed_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('teachers', function (Blueprint $table) {
            $table->dropColumn(['administrative_title', 'is_department_head']);
        });

        Schema::table('teacher_evaluations', function (Blueprint $table) {
            $table->dropColumn(['submitted_at', 'reviewed_at', 'returned_reason']);
        });
    }
};
