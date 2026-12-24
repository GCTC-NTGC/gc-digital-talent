@use('App\Enums\PoolOpportunityLength')
@use('App\Enums\PoolLanguage')
@use('App\Enums\SecurityStatus')
@use('App\Enums\PositionDuration')
@use('App\Enums\IndeterminateType')
@use('App\Enums\SpecificStaffingType')
@use('App\Enums\NumberOfPositions')
@use('App\Enums\OfficePresence')
@use('App\Enums\ProcessIntent')

<h2>@lang('job_poster.employment_details.title')</h2>
<ul>
    <li>
        <x-text-label>@lang('job_poster.employment_details.label_work_category')</x-text-label>
        {{ $pool->workStream->name }}
    </li>

    <li>
        <x-text-label>@lang('job_poster.employment_details.label_department')</x-text-label>
        {{ $pool->department->name }}
    </li>

    <li>
        <x-text-label>@lang('job_poster.employment_details.label_salary_range')</x-text-label>
        {{ $pool->classification->salary_range }} <x-footnote-ref id="1" />
    </li>

    <li>
        <x-text-label>@lang('job_poster.employment_details.label_deadline')</x-text-label>
        {{ $pool->formatted_closing_date }} <x-footnote-ref id="2" />
    </li>
    @if ($policyCompliance)
        @php
            $positionDuration = $pool->position_duration ?? [];
            $positionDurationLabels = [];
            if (in_array(PositionDuration::PERMANENT->name, $positionDuration)) {
                $positionDurationLabels[] = __('job_poster.employment_details.position_duration_permanent');
            }
            if (in_array(PositionDuration::TEMPORARY->name, $positionDuration)) {
                $positionDurationLabels[] = __('job_poster.employment_details.position_duration_specified_period');
            }
        @endphp
        <li>
            <x-text-label>@lang('job_poster.employment_details.label_position_duration')</x-text-label>
            {{ implode(', ', $positionDurationLabels) }} <x-footnote-ref :id="$positionDurationFootnote" />
        </li>

        @if (in_array(PositionDuration::PERMANENT->name, $pool->position_duration ?? []))
            <li>
                <x-text-label>@lang('job_poster.employment_details.label_indeterminate_staffing')</x-text-label>
                @enums($pool->indeterminate_staffing_type, IndeterminateType::class)
                <x-footnote-ref :id="$staffingMechanismFootnote" />
            </li>
        @endif

        @if (in_array(PositionDuration::TEMPORARY->name, $pool->position_duration ?? []))
            <li>
                <x-text-label>@lang('job_poster.employment_details.label_specified_period_staffing')</x-text-label>
                @enums($pool->specific_staffing_type, SpecificStaffingType::class)
                <x-footnote-ref :id="$staffingMechanismFootnote" />
            </li>

            @php
                $employmentLengthParts = [];
                if ($pool->employment_length_years) {
                    $employmentLengthParts[] = trans_choice(
                        'job_poster.employment_details.employment_length_years',
                        $pool->employment_length_years,
                    );
                }
                if ($pool->employment_length_months) {
                    $employmentLengthParts[] = trans_choice(
                        'job_poster.employment_details.employment_length_months',
                        $pool->employment_length_months,
                    );
                }
            @endphp
            <li>
                <x-text-label>@lang('job_poster.employment_details.label_employment_length')</x-text-label>
                {{ implode(', ', $employmentLengthParts) }}
            </li>
        @endif

        <li>
            <x-text-label>@lang('job_poster.employment_details.label_process_intent')</x-text-label>
            @enum($pool->process_intent, ProcessIntent::class)
            <x-footnote-ref :id="$processIntentFootnote" />
        </li>

        @unless ($pool->process_intent === ProcessIntent::POOL_CANDIDATES->name)
            <li>
                <x-text-label>@lang('job_poster.employment_details.label_number_of_positions')</x-text-label>
                @if (! is_null($pool->number_of_positions))
                    {{ $pool->number_of_positions }}
                @else
                    @enum($pool->known_number_of_positions, NumberOfPositions::class)
                @endif
            </li>
        @endunless

        <li>
            <x-text-label>@lang('job_poster.employment_details.label_office_locations')</x-text-label>
            {{ $pool->formatted_locations }} <x-footnote-ref :id="$officeLocationFootnote" />
        </li>

        @unless ($pool->process_intent === ProcessIntent::POOL_CANDIDATES->name)
            <li>
                <x-text-label>@lang('job_poster.employment_details.label_in_office_presence')</x-text-label>
                @enums($pool->office_presence, OfficePresence::class)
                <x-footnote-ref :id="$officePresenceFootnote" />
            </li>
        @endunless
    @else
        <li>
            <x-text-label>@lang('job_poster.employment_details.label_employment_length')</x-text-label>
            @enum($pool->opportunity_length, PoolOpportunityLength::class)
            <a href="{{ __('job_poster.employment_details.label_employment_length_url') }}" target="_blank"
                rel="noreferrer noopener">
                @lang('job_poster.employment_details.label_employment_length_url_label')
            </a>
        </li>
        <li>
            <x-text-label>@lang('job_poster.employment_details.label_department_work_location')</x-text-label>
            @if ($pool->is_remote)
                @lang('job_poster.work_location.remote_or_hybrid')
            @else
                {{ $pool->advertisement_location }}
            @endif
            <x-footnote-ref id="3" />
        </li>
    @endif

    <li>
        <x-text-label>@lang('job_poster.employment_details.label_department_language_requirement')</x-text-label>
        @enum($pool->advertisement_language, PoolLanguage::class)
        <x-footnote-ref :id="$languageRequirementFootnote" />
    </li>

    <li>
        <x-text-label>@lang('job_poster.employment_details.label_department_security_clearance')</x-text-label>
        @enum($pool->security_clearance, SecurityStatus::class)
        <x-footnote-ref :id="$securityClearanceFootnote" />
    </li>

    <li>
        <x-text-label>@lang('job_poster.employment_details.label_department_selection_process_number')</x-text-label>
        {{ $pool->process_number }}
    </li>
</ul>
