<?php

namespace App\Enums;

/**
 * Stored values of sar_submissions.status.
 */
enum SarStatus: string
{
    case Pending = 'pending';
    case Reviewed = 'reviewed';
    case Returned = 'returned';
}
