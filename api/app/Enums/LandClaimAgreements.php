<?php

namespace App\Enums;

use App\Traits\HasLocalization;

enum LandClaimAgreements
{
    use HasLocalization;

    case NUNAVUT;
    case YUKON;

    public static function getLangFilename(): string
    {
        return 'land_claim_agreements';
    }
}
