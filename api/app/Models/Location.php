<?php

namespace App\Models;

use App\Casts\LocalizedString;
use App\Enums\ProvinceOrTerritory;
use App\Utilities\LanguageHelpers;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * Class Location
 *
 * @property string $id
 * @property string $province_territory
 * @property array $name
 * @property Carbon $created_at
 * @property ?Carbon $updated_at
 * @property ?Carbon $deleted_at
 * @property string $formatted_name
 * @property LocationPool $pivot
 */
class Location extends Model
{
    use HasFactory;
    use SoftDeletes;

    protected $keyType = 'string';

    protected $casts = [
        'name' => LocalizedString::class,
    ];

    /**
     * Get the city and the province or territory in the current locale
     */
    protected function formattedName(): Attribute
    {
        $locale = app()->getLocale();

        return Attribute::get(function () use ($locale) {
            return collect([
                $this->name['localized'] ?? null,
                LanguageHelpers::localizeEnum($this->province_territory, ProvinceOrTerritory::class, $locale),
            ])->filter()->join(', ');
        });
    }

    /** @return BelongsToMany<Pool, $this> */
    public function pools(): BelongsToMany
    {
        return $this->belongsToMany(Pool::class);
    }

    public static function scopeWhereGeneralSearch(Builder $query, ?string $searchTerm)
    {
        return $query->when(! empty($searchTerm), function (Builder $q) use ($searchTerm) {
            $matchedProvinces = self::provincesMatchingLocalizedName($searchTerm);

            $q->where(function (Builder $q) use ($searchTerm, $matchedProvinces) {
                $q->where('name->en', 'ilike', "%{$searchTerm}%")
                    ->orWhere('name->fr', 'ilike', "%{$searchTerm}%")
                    ->orWhere('province_territory', 'ilike', "%{$searchTerm}%")
                    ->when(
                        ! empty($matchedProvinces),
                        fn (Builder $q) => $q->orWhereIn('province_territory', $matchedProvinces)
                    );
            });
        });
    }

    /** @return string[] */
    private static function provincesMatchingLocalizedName(string $searchTerm): array
    {
        $needle = Str::lower(Str::ascii($searchTerm));

        $matched = array_filter(
            ProvinceOrTerritory::cases(),
            function (ProvinceOrTerritory $case) use ($needle) {
                $localized = ProvinceOrTerritory::localizedString($case->name);

                return Str::contains(Str::lower(Str::ascii($localized['en'])), $needle)
                    || Str::contains(Str::lower(Str::ascii($localized['fr'])), $needle);
            }
        );

        return array_map(fn (ProvinceOrTerritory $case) => $case->name, $matched);
    }
}
