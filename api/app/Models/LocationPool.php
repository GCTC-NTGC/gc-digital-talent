<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\Pivot;
use Illuminate\Support\Carbon;

/**
 * Class LocationPool
 *
 * @property string $id
 * @property Carbon $created_at
 * @property ?Carbon $updated_at
 * @property ?bool $is_main_office
 */
class LocationPool extends Pivot
{
    protected $keyType = 'string';

    protected $table = 'location_pool';

    protected $casts = [
        'is_main_office' => 'boolean',
    ];

    protected static function booted(): void
    {
        // Convert false to null automatically so the unique index allows multiple non-main locations
        static::saving(function (LocationPool $pivot) {
            if ($pivot->is_main_office === false) {
                $pivot->is_main_office = null;
            }
        });
    }
}
