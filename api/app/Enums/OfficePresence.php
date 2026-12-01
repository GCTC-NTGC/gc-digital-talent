<?php

namespace App\Enums;

use App\Traits\HasLocalization;

enum OfficePresence
{
    use HasLocalization;

    case ON_SITE;
    case HYBRID;
    case REMOTE;

    public static function getLangFilename(): string
    {
        return 'office_presence';
    }
}
