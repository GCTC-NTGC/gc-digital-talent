<?php

namespace App\Enums;

use App\Traits\HasLocalization;

enum IndeterminateType
{
    use HasLocalization;

    case APPOINTMENT;
    case DEPLOYMENT;

    public static function getLangFilename(): string
    {
        return 'indeterminate_type';
    }
}
