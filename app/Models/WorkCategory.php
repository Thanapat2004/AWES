<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * กลุ่มงาน (5 กลุ่มตามแผนภูมิโครงสร้างการบริหาร)
 */
#[Fillable(['code', 'category_name', 'description', 'sort_order'])]
class WorkCategory extends Model
{
    /**
     * @return HasMany<SubTask, $this>
     */
    public function subTasks(): HasMany
    {
        return $this->hasMany(SubTask::class, 'category_id');
    }

    /**
     * @return HasMany<DutyAssignment, $this>
     */
    public function dutyAssignments(): HasMany
    {
        return $this->hasMany(DutyAssignment::class);
    }

    /**
     * Teachers whose main work group (สังกัดกลุ่มงานหลัก) is this one.
     *
     * @return HasMany<Teacher, $this>
     */
    public function teachers(): HasMany
    {
        return $this->hasMany(Teacher::class);
    }
}
