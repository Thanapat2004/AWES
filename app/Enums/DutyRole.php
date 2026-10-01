<?php

namespace App\Enums;

/**
 * Stored values of duty_assignments.role — docs/duty-assignments.md §1.2.
 * Display uses duty_assignments.role_title (the order's own wording); this enum is for counting, filtering and sorting.
 */
enum DutyRole: string
{
    case ViceDirector = 'vice_director';
    case AssistantDirector = 'assistant_director';
    case GroupHead = 'group_head';
    case Chair = 'chair';
    case Head = 'head';
    case ViceChair = 'vice_chair';
    case DeputyHead = 'deputy_head';
    case Secretary = 'secretary';
    case AssistantSecretary = 'assistant_secretary';
    case Advisor = 'advisor';
    case Member = 'member';

    public function label(): string
    {
        return match ($this) {
            self::ViceDirector => __('รองผู้อำนวยการกลุ่มงาน'),
            self::AssistantDirector => __('ผู้ช่วยผู้อำนวยการกลุ่มงาน'),
            self::GroupHead => __('หัวหน้ากลุ่มงาน'),
            self::Chair => __('ประธาน'),
            self::Head => __('หัวหน้างาน'),
            self::ViceChair => __('รองประธาน'),
            self::DeputyHead => __('รองหัวหน้างาน'),
            self::Secretary => __('กรรมการและเลขานุการ'),
            self::AssistantSecretary => __('กรรมการและผู้ช่วยเลขานุการ'),
            self::Advisor => __('ที่ปรึกษา'),
            self::Member => __('กรรมการ'),
        };
    }

    /**
     * Seniority used to pick a teacher's main work group; higher = more senior.
     */
    public function rank(): int
    {
        return match ($this) {
            self::ViceDirector => 95,
            self::AssistantDirector => 90,
            self::GroupHead => 80,
            self::Chair => 60,
            self::Head => 50,
            self::ViceChair => 45,
            self::DeputyHead => 40,
            self::Secretary => 30,
            self::AssistantSecretary => 20,
            self::Advisor => 15,
            self::Member => 10,
        };
    }

    /**
     * Roles shown as a badge in the directory (rank ≥ 30).
     */
    public function isKey(): bool
    {
        return $this->rank() >= 30;
    }
}
