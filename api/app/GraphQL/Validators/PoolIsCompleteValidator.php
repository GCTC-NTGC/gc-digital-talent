<?php

namespace App\GraphQL\Validators;

use App\Enums\AreaOfSelectionScope;
use App\Enums\ErrorCode;
use App\Enums\PoolAreaOfSelection;
use App\Enums\PoolLanguage;
use App\Enums\PoolSelectionLimitation;
use App\Enums\PositionDuration;
use App\Enums\ProcessIntent;
use App\Enums\ProvinceOrTerritory;
use App\Enums\SecurityStatus;
use App\Enums\SelectionScope;
use App\Rules\SkillNotDeleted;
use Carbon\Carbon;
use Closure;
use Illuminate\Support\Fluent;
use Illuminate\Validation\Rule;
use Nuwave\Lighthouse\Validation\Validator;

final class PoolIsCompleteValidator extends Validator
{
    /**
     * Return the validation rules.
     *
     * @return array<string, array<mixed>>
     */
    public function rules(): array
    {
        $endOfDay = Carbon::now()->endOfDay();

        return [
            // Pool name and classification
            'name.en' => ['string'],
            'name.fr' => ['string'],
            'classification_id' => ['required', 'uuid', 'exists:classifications,id'],
            'department_id' => ['required', 'uuid', 'exists:departments,id'],
            'work_stream_id' => ['required', 'uuid', 'exists:work_streams,id'],

            // Closing date
            'closing_date' => ['required', /* 'date_format:Y-m-d H:i:s', */ 'after:'.$endOfDay],

            // Your Impact and Work tasks
            'your_impact.en' => ['required', 'string'],
            'your_impact.fr' => ['required', 'string'],
            'key_tasks.en' => ['required', 'string'],
            'key_tasks.fr' => ['required', 'string'],

            // Essential skills and Asset skills
            'essential_skills' => ['required', 'array', 'min:1'],
            'essential_skills.*.id' => [
                'required',
                'uuid',
                'exists:skills,id',
                new SkillNotDeleted(),
            ],
            'nonessential_skills' => ['array'],
            'nonessential_skills.*.id' => ['uuid',
                'exists:skills,id',
                new SkillNotDeleted(),
            ],
            'pool_skills.*.required_skill_level' => [
                'required',
                'string',
            ],
            // Other requirements
            'advertisement_language' => ['required', Rule::in(array_column(PoolLanguage::cases(), 'name'))],
            'security_clearance' => ['required', Rule::in(array_column(SecurityStatus::cases(), 'name'))],
            ...$this->coreRequirementRules(),
            'additional_information.en' => ['required_with:additional_information.fr', 'string', 'nullable'],
            'additional_information.fr' => ['required_with:additional_information.en', 'string', 'nullable'],
            ...$this->specialNoteRules(),
            'about_us.en' => ['required_with:about_us.fr', 'string', 'nullable'],
            'about_us.fr' => ['required_with:about_us.en', 'string', 'nullable'],
            'what_to_expect_admission.en' => ['required_with:what_to_expect_admission.fr', 'string', 'nullable'],
            'what_to_expect_admission.fr' => ['required_with:what_to_expect_admission.en', 'string', 'nullable'],
            ...$this->advertisementDetailRules(),
            ...$this->areaOfSelectionRules(),
            'selection_limitations' => ['nullable', 'array', 'distinct'],
            'selection_limitations.*' => [
                Rule::in(array_column(PoolSelectionLimitation::cases(), 'name')),
                Rule::when(fn ($attributes) => $attributes->area_of_selection == PoolAreaOfSelection::EMPLOYEES->name,
                    [Rule::in(array_column(PoolSelectionLimitation::limitationsForEmployees(), 'name'))]
                ),
                Rule::when(fn ($attributes) => $attributes->area_of_selection == PoolAreaOfSelection::PUBLIC->name,
                    [Rule::in(array_column(PoolSelectionLimitation::limitationsForPublic(), 'name'))]
                ),
            ],
            'contact_email' => ['required', 'string'],
        ];
    }

    private function specialNoteRules(): array
    {
        if (config('feature.job_poster_policy_compliance')) {
            return [];
        }

        return [
            'special_note.en' => ['required_with:special_note.fr', 'string'],
            'special_note.fr' => ['required_with:special_note.en', 'string'],
        ];
    }

    /**
     * Rules for advertisement details section
     *
     * Area of selection and employment duration are no longer part of this section
     * when the feature flag is on so they are only required while it is off.
     * Delete this method once the job poster policy compliance feature is on everywhere.
     *
     * @return array<string, array<mixed>>
     */
    private function advertisementDetailRules(): array
    {
        if (config('feature.job_poster_policy_compliance')) {
            return [];
        }

        return [
            'opportunity_length' => ['required', 'string'],
            'area_of_selection' => ['required', Rule::in(array_column(PoolAreaOfSelection::cases(), 'name'))],
        ];
    }

    private function areaOfSelectionRules(): array
    {
        if (! config('feature.job_poster_policy_compliance')) {
            return [];
        }

        return [
            'selection_scope' => [
                'required',
                Rule::in(array_column(SelectionScope::cases(), 'name')),
            ],
            'area_of_selection_scope' => [
                'required',
                Rule::in(array_column(AreaOfSelectionScope::cases(), 'name')),
            ],
            'position_duration' => ['required', 'array'],
            'position_duration.*' => [
                Rule::in(array_column(PositionDuration::cases(), 'name')),
            ],
        ];
    }

    /**
     * Rules for the core requirements section
     *
     * Delete the deprecated rules and merge the rest into rules()
     * once the job poster policy compliance feature is on everywhere.
     *
     * @return array<string, array<mixed>>
     */
    private function coreRequirementRules(): array
    {
        if (! config('feature.job_poster_policy_compliance')) {
            return [
                'is_remote' => ['required', 'boolean'],
                'advertisement_location.en' => ['string', 'nullable', 'required_if:is_remote,false', 'required_with:advertisement_location.fr'],
                'advertisement_location.fr' => ['string', 'nullable', 'required_if:is_remote,false', 'required_with:advertisement_location.en'],
            ];
        }

        $hasOffices = fn ($attributes) => $attributes->process_intent !== ProcessIntent::POOL_CANDIDATES->name;

        return [
            'process_intent' => ['required', Rule::in(array_column(ProcessIntent::cases(), 'name'))],
            'number_of_positions' => [
                'nullable',
                'required_if:process_intent,'.ProcessIntent::SPECIFIC_POSITIONS->name,
                'integer',
                'min:0',
            ],
            'office_presence' => [Rule::when($hasOffices, ['required', 'array'])],
            'locations' => [Rule::when($hasOffices, [$this->mainOfficeRule()])],
            'land_claim_agreements' => [Rule::when($this->hasLandClaimLocation(...), ['required', 'array'])],
        ];
    }

    private function mainOfficeRule(): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail) {
            $hasMainOffice = collect($value ?? [])->contains(
                fn ($location) => (bool) ($location['pivot']['is_main_office'] ?? false)
            );

            if (! $hasMainOffice) {
                $fail(ErrorCode::MAIN_OFFICE_REQUIRED->name);
            }
        };
    }

    private function hasLandClaimLocation(Fluent $attributes): bool
    {
        return collect($attributes->locations ?? [])->contains(
            fn ($location) => in_array(
                $location['province_territory'] ?? null,
                ProvinceOrTerritory::landClaimAgreements()
            )
        );
    }

    public function messages(): array
    {
        return [
            'required' => ':attribute required',
            'exists' => ':attribute does not exist.',
            'closing_date.required' => ErrorCode::CLOSING_DATE_REQUIRED->name,
            'closing_date.after' => ErrorCode::CLOSING_DATE_FUTURE->name,
            'advertisement_location.*.required_if' => ErrorCode::LOCATION_REQUIRED->name,
            'advertisement_location.*.required_with' => 'You must enter both french and english fields for the advertisement_location',
            'in' => ':attribute does not contain a valid value.',
            'essential_skills.required' => ErrorCode::ESSENTIAL_SKILL_REQUIRED->name,
            'essential_skills.*.id.'.SkillNotDeleted::class => ErrorCode::ESSENTIAL_SKILLS_CONTAINS_DELETED->name,
            'nonessential_skills.*.id.'.SkillNotDeleted::class => ErrorCode::NONESSENTIAL_SKILLS_CONTAINS_DELETED->name,
            'key_tasks.en.required' => ErrorCode::ENGLISH_KEY_TASKS_REQUIRED->name,
            'key_tasks.fr.required' => ErrorCode::FRENCH_KEY_TASKS_REQUIRED->name,
            'your_impact.en.required' => ErrorCode::ENGLISH_YOUR_IMPACT_REQUIRED->name,
            'your_impact.fr.required' => ErrorCode::FRENCH_YOUR_IMPACT_REQUIRED->name,
            'special_note.en.required' => ErrorCode::ENGLISH_SPECIAL_NOTE_REQUIRED->name,
            'special_note.fr.required' => ErrorCode::FRENCH_SPECIAL_NOTE_REQUIRED->name,
            'area_of_selection.required' => ErrorCode::POOL_AREA_OF_SELECTION_REQUIRED->name,
            'contact_email' => ErrorCode::CONTACT_EMAIL_REQUIRED->name,
        ];
    }
}
