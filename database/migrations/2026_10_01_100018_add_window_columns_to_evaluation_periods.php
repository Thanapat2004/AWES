<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * docs/admin.md §3.1 — the submission window of a round (opens_at / closes_at), separate from
 * start_date / end_date (the work period being evaluated).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('evaluation_periods', function (Blueprint $table) {
            $table->string('form_key', 50)->default('kso3-2568')->after('end_date');
            $table->string('status', 20)->default('draft')->after('form_key');
            $table->dateTime('opens_at')->nullable()->after('status');
            $table->dateTime('closes_at')->nullable()->after('opens_at');
            $table->dateTime('review_closes_at')->nullable()->after('closes_at');
            $table->text('notice')->nullable()->after('review_closes_at');
            $table->foreignId('opened_by')->nullable()->after('notice')->constrained('users')->nullOnDelete();
            $table->foreignId('closed_by')->nullable()->after('opened_by')->constrained('users')->nullOnDelete();
        });

        // Existing rounds keep behaving as before: open from start_date 00:00 to end_date 23:59:59.
        foreach (DB::table('evaluation_periods')->get(['id', 'start_date', 'end_date']) as $period) {
            DB::table('evaluation_periods')->where('id', $period->id)->update([
                'status' => 'open',
                'opens_at' => Carbon::parse($period->start_date)->startOfDay(),
                'closes_at' => Carbon::parse($period->end_date)->endOfDay()->startOfSecond(),
            ]);
        }
    }

    public function down(): void
    {
        Schema::table('evaluation_periods', function (Blueprint $table) {
            $table->dropConstrainedForeignId('opened_by');
            $table->dropConstrainedForeignId('closed_by');
            $table->dropColumn(['form_key', 'status', 'opens_at', 'closes_at', 'review_closes_at', 'notice']);
        });
    }
};
