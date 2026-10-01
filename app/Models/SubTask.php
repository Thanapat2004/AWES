<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * งาน / คณะกรรมการตามคำสั่ง (code = เลขข้อ เช่น 3, 3.1)
 */
#[Fillable(['category_id', 'parent_id', 'code', 'sub_task_name', 'description', 'sort_order'])]
class SubTask extends Model
{
    /**
     * @return BelongsTo<WorkCategory, $this>
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(WorkCategory::class, 'category_id');
    }

    /**
     * @return BelongsTo<SubTask, $this>
     */
    public function parent(): BelongsTo
    {
        return $this->belongsTo(SubTask::class, 'parent_id');
    }

    /**
     * @return HasMany<SubTask, $this>
     */
    public function children(): HasMany
    {
        return $this->hasMany(SubTask::class, 'parent_id');
    }

    /**
     * @return HasMany<DutyAssignment, $this>
     */
    public function dutyAssignments(): HasMany
    {
        return $this->hasMany(DutyAssignment::class);
    }
}
