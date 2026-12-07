<?php

namespace App\GraphQL\Validators;

use App\Enums\LandClaimAgreements;
use App\Enums\NumberOfPositions;
use App\Enums\NumberOfPositions;
use App\Enums\OfficePresence;
use App\Enums\OfficePresence;
use App\Enums\PoolLanguage;
use App\Enums\ProcessIntent;
use App\Enums\ProcessIntent;
use App\Enums\ProvinceOrTerritory;
use App\Enums\ProvinceOrTerritory;
use App\Enums\SecurityStatus;
use App\Models\Location;
use App\Rules\HasMainOffice;
use Illuminate\Validation\Rule;
use Nuwave\Lighthouse\Validation\Validator;

class UpdateProcessCoreRequirementsInputValidator extends Validator
{
    /**
     * Return the validation rules.
     *
     * @return array<string, array<mixed>>
     */
    public function rules(): array
    {
        $syncedLocations = $this->arg('locations.sync') ?? [];

        $specificPositions = ProcessIntent::SPECIFIC_POSITIONS->name;
        $mainOfficeRequired = in_array($this->arg('processIntent'), [
            $specificPositions,
            ProcessIntent::ANTICIPATORY->name,
        ]);

        $landClaimAgreementsRequired = Location::whereIn('id', array_column($syncedLocations, 'id'))
            ->whereIn('province_territory', ProvinceOrTerritory::landClaimAgreements())
            ->exists();

        return [
            'processIntent' => [
                'required',
                Rule::in(array_column(ProcessIntent::cases(), 'name')),
            ],
            'knownNumberOfPositions' => [
                'nullable',
                Rule::in(array_column(NumberOfPositions::cases(), 'name')),
            ],
            'numberOfPositions' => [
                'nullable',
                'required_if:processIntent,'.$specificPositions,
                'integer',
                'min:0',
            ],
            'exceedsLocationLimit' => ['nullable', 'boolean'],
            'landClaimAgreements' => [
                'nullable',
                Rule::requiredIf($landClaimAgreementsRequired),
                'array',
            ],
            'landClaimAgreements.*' => [
                'distinct',
                Rule::in(array_column(LandClaimAgreements::cases(), 'name')),
            ],
            'officePresence' => [
                'required',
                'array',
            ],
            'officePresence.*' => [
                'distinct',
                Rule::in(array_column(OfficePresence::cases(), 'name')),
            ],
            'locations.sync' => [
                'nullable',
                Rule::requiredIf($mainOfficeRequired),
                'array',
                new HasMainOffice($mainOfficeRequired),
            ],
            'locations.sync.*.id' => [
                'required',
                'uuid',
                'distinct',
                'exists:locations,id',
            ],
            'locations.sync.*.isMainOffice' => ['boolean'],
            'language' => [
                'nullable',
                Rule::in(array_column(PoolLanguage::cases(), 'name')),
            ],
            'securityClearance' => [
                'nullable',
                Rule::in(array_column(SecurityStatus::cases(), 'name')),
            ],
        ];
    }
}
