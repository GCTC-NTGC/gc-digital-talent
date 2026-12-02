<?php

namespace Database\Factories;

use App\Enums\ProvinceOrTerritory;
use App\Models\Location;
use App\Models\Model;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Location>
 */
class LocationFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'province_territory' => $this->faker->enum(ProvinceOrTerritory::class),
            'name' => $this->faker->localizedString(value: $this->faker->city(), suffixLocale: true),
        ];
    }
}
