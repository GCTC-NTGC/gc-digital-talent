<?php

namespace Database\Seeders;

use App\Models\Location;
use Exception;
use Illuminate\Database\Seeder;

class LocationSeeder extends Seeder
{
    /**
     * Run the database seeds.
     *
     * @return void
     */
    public function run()
    {
        $fileContents = file_get_contents(base_path('database/seeders/LocationSeeder.data.json'));
        if (! $fileContents) {
            throw new Exception('Failed to load JSON file');
        }
        $fileJson = json_decode($fileContents);
        if (! $fileJson) {
            throw new Exception('Failed to decode JSON file');
        }
        $models = $fileJson->data->locations;

        foreach ($models as $model) {
            Location::updateOrCreate(
                [
                    'name->en' => $model->name->en,
                    'name->fr' => $model->name->fr,
                    'province_territory' => $model->provinceTerritory,
                ],
                [
                    'name' => [
                        'en' => $model->name->en,
                        'fr' => $model->name->fr,
                    ],
                    'province_territory' => $model->provinceTerritory,
                ]
            );
        }
    }
}
