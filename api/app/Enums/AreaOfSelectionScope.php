<?php

namespace App\Enums;

use App\Traits\HasLocalization;

enum AreaOfSelectionScope
{
    use HasLocalization;

    case NATIONAL;
    case EXCEPTION;
    case DEPARTMENT;
    case CUSTOM;

    public static function getLangFilename(): string
    {
        return 'area_of_selection_scope';
    }
}
