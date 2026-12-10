<?php

namespace App\Enums;

use App\Traits\HasLocalization;

enum ProcessIntent
{
    use HasLocalization;

    case SPECIFIC_POSITIONS;
    case POOL_CANDIDATES;
    case ANTICIPATORY;

    public static function getLangFilename(): string
    {
        return 'process_intent';
    }
}
