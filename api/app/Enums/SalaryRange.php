<?php

namespace App\Enums;

use App\Traits\HasLocalization;

enum SalaryRange
{
    use HasLocalization;

    case BETWEEN_0_39999;
    case BETWEEN_40000_59999;
    case BETWEEN_60000_79999;
    case BETWEEN_80000_99999;
    case BETWEEN_100000_119999;
    case BETWEEN_120000_149999;
    case OVER_150000;

    public static function getLangFilename(): string
    {
        return 'salary_range';
    }
}
