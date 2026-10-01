<?php

namespace App\Enums;

/**
 * Stored values of teacher_evaluations.status.
 */
enum EvaluationStatus: string
{
    case Draft = 'draft';
    case Submitted = 'submitted';
    case Reviewed = 'reviewed';

    // ผู้บังคับบัญชาส่งกลับให้แก้ไข — the teacher may edit again
    case Returned = 'returned';
}
