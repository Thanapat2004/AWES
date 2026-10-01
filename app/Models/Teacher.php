<?php

namespace App\Models;

use App\Observers\OrgChartObserver;
use Database\Factories\TeacherFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\ObservedBy;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;

#[Fillable([
    'user_id', 'prefix', 'first_name', 'last_name', 'position', 'academic_rank',
    'academic_standing', 'administrative_title', 'department', 'work_category_id', 'is_department_head',
    'phone_number', 'email', 'address', 'avatar_url',
])]
#[ObservedBy(OrgChartObserver::class)]
class Teacher extends Model
{
    /** @use HasFactory<TeacherFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['is_department_head' => 'boolean'];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return HasMany<TeacherEvaluation, $this>
     */
    public function evaluations(): HasMany
    {
        return $this->hasMany(TeacherEvaluation::class);
    }

    /**
     * @return HasMany<SarSubmission, $this>
     */
    public function sarSubmissions(): HasMany
    {
        return $this->hasMany(SarSubmission::class);
    }

    /**
     * สังกัดกลุ่มงานหลัก
     *
     * @return BelongsTo<WorkCategory, $this>
     */
    public function workGroup(): BelongsTo
    {
        return $this->belongsTo(WorkCategory::class, 'work_category_id');
    }

    /**
     * @return HasMany<DutyAssignment, $this>
     */
    public function dutyAssignments(): HasMany
    {
        return $this->hasMany(DutyAssignment::class);
    }

    /**
     * Public URL of the photo (avatar_url stores a path on the public disk, e.g. avatars/jiraphat.webp).
     */
    protected function avatarSrc(): Attribute
    {
        return Attribute::get(fn () => $this->avatar_url
            ? Storage::disk('public')->url($this->avatar_url)
            : null);
    }

    public function fullName(): string
    {
        return trim("{$this->prefix}{$this->first_name} {$this->last_name}");
    }
}
