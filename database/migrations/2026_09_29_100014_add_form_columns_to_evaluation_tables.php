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
        Schema::table('teacher_evaluations', function (Blueprint $table) {
            $table->string('form_key', 50)->default('kso3-2568')->after('evaluated_by');
            $table->string('grade_levels_taught')->nullable()->after('subjects_taught');
            $table->unsignedSmallInteger('sick_leave_times')->default(0)->after('teaching_hours_per_week');
            $table->unsignedSmallInteger('personal_leave_times')->default(0)->after('sick_leave_days');
            $table->unsignedSmallInteger('other_leave_times')->default(0)->after('personal_leave_days');
            $table->string('other_leave_type')->nullable()->after('other_leave_days');
            $table->unsignedSmallInteger('late_count')->default(0)->after('other_leave_type');
        });

        Schema::table('evaluation_component_scores', function (Blueprint $table) {
            $table->json('details')->nullable()->after('full_score');
            $table->decimal('self_raw_score', 6, 2)->nullable()->after('self_score');
            $table->decimal('supervisor_raw_score', 6, 2)->nullable()->after('supervisor_score');
        });

        Schema::table('academic_years', function (Blueprint $table) {
            $table->decimal('achievement_target_percent', 5, 2)->default(68.00)->after('is_current');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('teacher_evaluations', function (Blueprint $table) {
            $table->dropColumn([
                'form_key', 'grade_levels_taught', 'sick_leave_times', 'personal_leave_times',
                'other_leave_times', 'other_leave_type', 'late_count',
            ]);
        });

        Schema::table('evaluation_component_scores', function (Blueprint $table) {
            $table->dropColumn(['details', 'self_raw_score', 'supervisor_raw_score']);
        });

        Schema::table('academic_years', function (Blueprint $table) {
            $table->dropColumn('achievement_target_percent');
        });
    }
};
