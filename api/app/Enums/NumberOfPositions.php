<?php

namespace App\Enums;

use App\Traits\HasLocalization;

enum NumberOfPositions
{
    use HasLocalization;

    case SPECIFIED;
    case UNSPECIFIED;

    public static function getLangFilename(): string
    {
        return 'number_of_positions';
    }
}
