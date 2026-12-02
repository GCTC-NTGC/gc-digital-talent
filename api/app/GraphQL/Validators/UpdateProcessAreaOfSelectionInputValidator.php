<?php

namespace App\GraphQL\Validators;

use App\Enums\AreaOfSelectionCriteria;
use App\Enums\AreaOfSelectionExclusionReason;
use App\Enums\AreaOfSelectionScope;
use App\Enums\IndeterminateType;
use App\Enums\PositionDuration;
use App\Enums\SelectionScope;
use App\Enums\SpecificStaffingType;
use Illuminate\Validation\Rule;
use Nuwave\Lighthouse\Validation\Validator;

class UpdateProcessAreaOfSelectionInputValidator extends Validator
{
    /**
     * Return the validation rules.
     *
     * @return array<string, array<mixed>>
     */
    public function rules(): array
    {
        $exception = AreaOfSelectionScope::EXCEPTION->name;
        $custom = AreaOfSelectionScope::CUSTOM->name;
        $indeterminate = PositionDuration::INDETERMINATE->name;
        $specific = PositionDuration::SPECIFIC->name;

        return [
            'selectionScope' => [
                'required',
                Rule::in(array_column(SelectionScope::cases(), 'name')),
            ],
            'areaOfSelectionScope' => [
                'required',
                Rule::in(array_column(AreaOfSelectionScope::cases(), 'name')),
            ],
            'areaOfSelectionExclusionReason' => [
                'required_if:areaOfSelectionScope,'.$exception,
                Rule::in(array_column(AreaOfSelectionExclusionReason::cases(), 'name')),
            ],
            'areOfSelectionCriteria' => [
                'required_if:areaOfSelectionScope,'.$exception.','.$custom,
                Rule::in(array_column(AreaOfSelectionCriteria::cases(), 'name')),
            ],
            'includesSlidingArea' => ['boolean'],
            'customAreaOfSelection' => [
                'required_if:areaOfSelectionScope,'.$exception.','.$custom,
                'array',
            ],
            'customAreaOfSelection.en' => ['required_with:customAreaOfSelection.fr', 'string', 'nullable'],
            'customAreaOfSelection.fr' => ['required_with:customAreaOfSelection.en', 'string', 'nullable'],
            'positionDuration' => [
                'required',
                Rule::in(array_column(PositionDuration::cases(), 'name')),
            ],
            'indeterminateType' => [
                'required_if:positionDuration,'.$indeterminate,
                Rule::in(array_column(IndeterminateType::cases(), 'name')),
            ],
            'specificStaffingType' => [
                'required_if:positionDuration,'.$specific,
                Rule::in(array_column(SpecificStaffingType::cases(), 'name')),
            ],
            'employmentLengthYears' => [
                'required_if:positionDuration,'.$specific,
                'integer',
                'min:0',
            ],
            'employmentLengthMonths' => [
                'required_if:positionDuration,'.$specific,
                'integer',
                'between:0,12',
            ],
        ];
    }
}
