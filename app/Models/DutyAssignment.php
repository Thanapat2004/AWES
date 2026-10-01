<?php

namespace App\Models;

use App\Enums\DutyRole;
use App\Observers\OrgChartObserver;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\ObservedBy;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * การแต่งตั้งตามคำสั่งโรงเรียน (ใครเป็นอะไรในงานไหน ปีการศึกษาใด) — not a task tracker.
 */
#[Fillable([
    'teacher_id', 'work_category_id', 'sub_task_id', 'role', 'role_title',
    'academic_year', 'order_no', 'sort_order',
])]
#[ObservedBy(OrgChartObserver::class)]
class DutyAssignment extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['role' => DutyRole::class];
    }

    /**
     * @return BelongsTo<Teacher, $this>
     */
    public function teacher(): BelongsTo
    {
        return $this->belongsTo(Teacher::class);
    }

    /**
     * @return BelongsTo<WorkCategory, $this>
     */
    public function workCategory(): BelongsTo
    {
        return $this->belongsTo(WorkCategory::class);
    }

    /**
     * @return BelongsTo<SubTask, $this>
     */
    public function subTask(): BelongsTo
    {
        return $this->belongsTo(SubTask::class);
    }
}
