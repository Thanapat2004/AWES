<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->boolean('must_change_password')->default(true)->after('is_active');
        });

        // Accounts created before this column existed chose their own password.
        DB::table('users')->update(['must_change_password' => false]);

        Schema::table('teachers', function (Blueprint $table) {
            $table->string('academic_rank', 20)->nullable()->after('position');
            $table->string('academic_standing', 50)->nullable()->after('academic_rank');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('must_change_password');
        });

        Schema::table('teachers', function (Blueprint $table) {
            $table->dropColumn(['academic_rank', 'academic_standing']);
        });
    }
};
