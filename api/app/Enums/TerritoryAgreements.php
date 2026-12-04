<?php

namespace App\Enums;

use App\Traits\HasLocalization;

enum TerritoryAgreements
{
    use HasLocalization;

    case NUNAVUT;
    case YUKON;

    public static function getLangFilename(): string
    {
        return 'territory_agreements';
    }
}
