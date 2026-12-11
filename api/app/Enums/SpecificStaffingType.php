<?php

namespace App\Enums;

use App\Traits\HasLocalization;

enum SpecificStaffingType
{
    use HasLocalization;

    case TERM_APPOINTMENT;
    case TERM_DEPLOYMENT;
    case ASSIGNMENT;
    case SECONDMENT;
    case ACTING;
    case SEASONAL;
    case STUDENT;
    case CASUAL;

    public static function getLangFilename(): string
    {
        return 'specific_staffing_type';
    }
}
