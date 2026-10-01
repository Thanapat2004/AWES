<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * กลุ่มงาน / งานตามคำสั่ง / การแต่งตั้ง — docs/duty-assignments.md §1.1
 */
return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('work_categories', function (Blueprint $table) {
            $table->string('code', 40)->nullable()->unique()->after('id');
            $table->unsignedTinyInteger('sort_order')->default(0)->after('description');
        });

        Schema::table('sub_tasks', function (Blueprint $table) {
            $table->foreignId('parent_id')->nullable()->after('category_id')->constrained('sub_tasks')->nullOnDelete();
            $table->string('code', 20)->nullable()->after('parent_id');
            $table->unsignedSmallInteger('sort_order')->default(0)->after('description');
            $table->unique(['category_id', 'code']);
        });

        Schema::table('teachers', function (Blueprint $table) {
            $table->foreignId('work_category_id')->nullable()->after('department')->constrained()->nullOnDelete();
        });

        Schema::create('duty_assignments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('teacher_id')->constrained()->cascadeOnDelete();
            $table->foreignId('work_category_id')->constrained()->restrictOnDelete();
            // null = บทบาทระดับกลุ่มงาน (รองผู้อำนวยการ / ผู้ช่วยผู้อำนวยการ / หัวหน้ากลุ่มงาน)
            $table->foreignId('sub_task_id')->nullable()->constrained()->cascadeOnDelete();
            $table->string('role', 30);
            $table->string('role_title', 150);
            $table->string('academic_year', 10);
            $table->string('order_no', 20);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();

            $table->unique(
                ['teacher_id', 'work_category_id', 'sub_task_id', 'role_title', 'academic_year'],
                'duty_assignments_unique',
            );
            $table->index(['academic_year', 'work_category_id']);
            $table->index(['teacher_id', 'academic_year']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('duty_assignments');

        Schema::table('teachers', function (Blueprint $table) {
            $table->dropConstrainedForeignId('work_category_id');
        });

        Schema::table('sub_tasks', function (Blueprint $table) {
            $table->dropUnique(['category_id', 'code']);
            $table->dropConstrainedForeignId('parent_id');
            $table->dropColumn(['code', 'sort_order']);
        });

        Schema::table('work_categories', function (Blueprint $table) {
            $table->dropUnique(['code']);
            $table->dropColumn(['code', 'sort_order']);
        });
    }
};
