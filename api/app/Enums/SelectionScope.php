<?php

namespace App\Enums;

use App\Traits\HasLocalization;

enum SelectionScope
{
    use HasLocalization;

    case INTERNAL;
    case EXTERNAL;

    public static function getLangFilename(): string
    {
        return 'selection_scope';
    }
}
