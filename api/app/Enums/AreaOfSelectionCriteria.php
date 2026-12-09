<?php

namespace App\Enums;

use App\Traits\HasLocalization;

enum AreaOfSelectionCriteria
{
    use HasLocalization;

    case GEOGRAPHIC;
    case ORGANIZATIONAL;
    case OCCUPATIONAL;
    case DESIGNATED_EQUITY_GROUPS;

    public static function getLangFilename(): string
    {
        return 'area_of_selection_criteria';
    }
}
