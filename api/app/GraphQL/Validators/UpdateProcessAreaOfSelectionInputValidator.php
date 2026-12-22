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

        $positionDuration = $this->arg('positionDuration') ?? [];
        $isPermanent = in_array(PositionDuration::PERMANENT->name, $positionDuration);
        $isTemporary = in_array(PositionDuration::TEMPORARY->name, $positionDuration);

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
                'nullable',
                'required_if:areaOfSelectionScope,'.$exception,
                Rule::in(array_column(AreaOfSelectionExclusionReason::cases(), 'name')),
            ],
            'areaOfSelectionCriteria' => [
                'nullable',
                'required_if:areaOfSelectionScope,'.$exception.','.$custom,
                'array',
            ],
            'areaOfSelectionCriteria.*' => [
                'distinct',
                Rule::in(array_column(AreaOfSelectionCriteria::cases(), 'name')),
            ],
            'includesSlidingArea' => ['nullable', 'boolean'],
            'customAreaOfSelection' => [
                'nullable',
                'required_if:areaOfSelectionScope,'.$exception.','.$custom,
                'array',
            ],
            'customAreaOfSelection.en' => ['required_with:customAreaOfSelection.fr', 'string', 'nullable'],
            'customAreaOfSelection.fr' => ['required_with:customAreaOfSelection.en', 'string', 'nullable'],
            'positionDuration' => [
                'required',
                'array',
            ],
            'positionDuration.*' => [
                'distinct',
                Rule::in(array_column(PositionDuration::cases(), 'name')),
            ],
            'indeterminateType' => [
                'nullable',
                Rule::requiredIf($isPermanent),
                'array',
            ],
            'indeterminateType.*' => [
                'distinct',
                Rule::in(array_column(IndeterminateType::cases(), 'name')),
            ],
            'specificStaffingType' => [
                'nullable',
                Rule::requiredIf($isTemporary),
                'array',
            ],
            'specificStaffingType.*' => [
                'distinct',
                Rule::in(array_column(SpecificStaffingType::cases(), 'name')),
            ],
            'employmentLengthYears' => [
                'nullable',
                Rule::requiredIf($isTemporary),
                'integer',
                'min:0',
            ],
            'employmentLengthMonths' => [
                'nullable',
                Rule::requiredIf($isTemporary),
                'integer',
                'between:0,12',
            ],
        ];
    }
}
