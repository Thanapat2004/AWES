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
        Schema::create('evaluation_component_scores', function (Blueprint $table) {
            $table->id();
            $table->foreignId('teacher_eval_id')->constrained('teacher_evaluations')->cascadeOnDelete();
            $table->unsignedTinyInteger('component_no');
            $table->string('component_name');
            $table->decimal('full_score', 5, 2);
            $table->decimal('self_score', 5, 2)->nullable();
            $table->string('self_evidence_url')->nullable();
            $table->decimal('supervisor_score', 5, 2)->nullable();
            $table->text('supervisor_remark')->nullable();
            $table->timestamps();

            $table->unique(['teacher_eval_id', 'component_no']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('evaluation_component_scores');
    }
};
