<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * docs/admin.md §3.2 — per-teacher deadline extension of a round.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('evaluation_period_extensions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('period_id')->constrained('evaluation_periods')->cascadeOnDelete();
            $table->foreignId('teacher_id')->constrained()->cascadeOnDelete();
            $table->dateTime('until');
            $table->string('reason', 255);
            $table->foreignId('granted_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['period_id', 'teacher_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('evaluation_period_extensions');
    }
};
