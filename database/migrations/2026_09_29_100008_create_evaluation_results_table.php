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
        Schema::create('evaluation_results', function (Blueprint $table) {
            $table->id();
            $table->foreignId('teacher_eval_id')->unique()->constrained('teacher_evaluations')->cascadeOnDelete();
            $table->decimal('total_self_score', 6, 2)->nullable();
            $table->decimal('total_supervisor_score', 6, 2)->nullable();
            $table->string('result_level', 20)->nullable();
            $table->text('supervisor_comment')->nullable();
            $table->date('self_signed_date')->nullable();
            $table->date('supervisor_signed_date')->nullable();
            $table->boolean('acknowledged')->default(false);
            $table->date('acknowledged_date')->nullable();
            $table->string('witness_name')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('evaluation_results');
    }
};
