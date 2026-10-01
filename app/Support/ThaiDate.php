<?php

namespace App\Support;

use Carbon\CarbonInterface;

/**
 * Thai dates for printed documents: "25 กันยายน 2569" (Buddhist year).
 */
final class ThaiDate
{
    private const MONTHS = [
        1 => 'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
        'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
    ];

    public static function long(?CarbonInterface $date): string
    {
        if ($date === null) {
            return '';
        }

        $date = $date->copy()->setTimezone(config('app.timezone'));

        return $date->day.' '.self::MONTHS[$date->month].' '.($date->year + 543);
    }

    /**
     * Arabic digits → Thai digits (๐–๙).
     */
    public static function thaiDigits(string $value): string
    {
        return strtr($value, ['0' => '๐', '1' => '๑', '2' => '๒', '3' => '๓', '4' => '๔', '5' => '๕', '6' => '๖', '7' => '๗', '8' => '๘', '9' => '๙']);
    }
}
