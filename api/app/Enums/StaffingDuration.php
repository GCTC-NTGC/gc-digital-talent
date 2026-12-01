<?php

namespace App\Enums;

use App\Traits\HasLocalization;

enum StaffingDuration
{
    use HasLocalization;

    case INDETERMINATE;
    case SPECIFIC;

    public static function getLangFilename(): string
    {
        return 'staffing_duration';
    }
}
