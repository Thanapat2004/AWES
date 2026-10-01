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
        Schema::create('teacher_evaluations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('teacher_id')->constrained()->restrictOnDelete();
            $table->foreignId('period_id')->constrained('evaluation_periods')->restrictOnDelete();
            $table->foreignId('evaluated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('position_at_eval')->nullable();
            $table->decimal('salary', 10, 2)->nullable();
            $table->string('school_name')->nullable();
            $table->text('subjects_taught')->nullable();
            $table->decimal('teaching_hours_per_week', 4, 1)->nullable();
            $table->decimal('sick_leave_days', 5, 1)->default(0);
            $table->decimal('personal_leave_days', 5, 1)->default(0);
            $table->decimal('other_leave_days', 5, 1)->default(0);
            $table->string('status', 20)->default('draft');
            $table->timestamps();

            $table->unique(['teacher_id', 'period_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('teacher_evaluations');
    }
};
