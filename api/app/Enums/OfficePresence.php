<?php

namespace App\Enums;

use App\Traits\HasLocalization;

enum FlexibleWorkLocation
{
    use HasLocalization;

    case REMOTE;
    case HYBRID;
    case ON_SITE;

    public static function getLangFilename(): string
    {
        return 'office_presence';
    }
}
