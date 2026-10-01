<?php

namespace App\Enums;

/**
 * announcements.category — docs/admin.md §3.3.
 */
enum AnnouncementCategory: string
{
    case General = 'general';
    case Evaluation = 'evaluation';
    case Sar = 'sar';
    case Urgent = 'urgent';

    public function label(): string
    {
        return match ($this) {
            self::General => __('ทั่วไป'),
            self::Evaluation => __('การประเมิน'),
            self::Sar => 'SAR',
            self::Urgent => __('ด่วน'),
        };
    }
}
