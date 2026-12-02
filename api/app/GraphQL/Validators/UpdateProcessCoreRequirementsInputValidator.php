<?php

namespace App\GraphQL\Validators;

use App\Enums\FlexibleWorkLocation;
use App\Enums\NumberOfPositions;
use App\Enums\ProcessIntent;
use App\Enums\TerritoryAgreements;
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
        $specificPositions = ProcessIntent::SPECIFIC_POSITIONS->name;

        return [
            'processIntent' => [
                'required',
                Rule::in(array_column(ProcessIntent::cases(), 'name')),
            ],
            'knownNumberOfPositions' => [
                Rule::in(array_column(NumberOfPositions::cases(), 'name')),
            ],
            'numberOfPositions' => [
                'required_if:processIntent,'.$specificPositions,
                'integer',
                'min:0',
            ],
            'exceedsLocationLimit' => ['boolean'],
            'territoryAgreements' => ['array'],
            'territoryAgreements.*' => [
                'distinct',
                Rule::in(array_column(TerritoryAgreements::cases(), 'name')),
            ],
            'officePresence' => [
                'required',
                Rule::in(array_column(FlexibleWorkLocation::cases(), 'name')),
            ],
        ];
    }
}
