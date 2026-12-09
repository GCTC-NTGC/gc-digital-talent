<?php

namespace App\Enums;

use App\Traits\HasLocalization;

enum AreaOfSelectionExclusionReason
{
    use HasLocalization;

    case AUTHORITY_APPROVED;
    case EQUITY_UNDER_REPRESENTATION;
    case NON_PSEA_ORGANIZATION;
    case SIX_MONTHS_OR_LESS;
    case SEASONAL;
    case SECURITY_REQUIREMENT;
    case STUDENT_APPOINTMENT;

    public static function getLangFilename(): string
    {
        return 'area_of_selection_exclusion_reason';
    }
}
