@use('App\Enums\AreaOfSelectionScope')
@use('App\Enums\LandClaimAgreements')
@use('App\Enums\PoolAreaOfSelection')
@use('App\Enums\PositionDuration')
@use('App\Enums\ProcessIntent')
@use('App\Enums\SelectionScope')
@php
    $policyCompliance = config('feature.job_poster_policy_compliance');

    $footnoteNumber = 2;
    $positionDurationFootnote = null;
    $staffingMechanismFootnote = null;
    $processIntentFootnote = null;
    $officeLocationFootnote = null;
    $officePresenceFootnote = null;

    if ($policyCompliance) {
        $positionDuration = $pool->position_duration ?? [];
        $positionDurationFootnote = ++$footnoteNumber;
        if (
            in_array(PositionDuration::PERMANENT->name, $positionDuration) ||
            in_array(PositionDuration::TEMPORARY->name, $positionDuration)
        ) {
            $staffingMechanismFootnote = ++$footnoteNumber;
        }
        $processIntentFootnote = ++$footnoteNumber;
        $officeLocationFootnote = ++$footnoteNumber;
        if ($pool->process_intent !== ProcessIntent::POOL_CANDIDATES->name) {
            $officePresenceFootnote = ++$footnoteNumber;
        }
    } else {
        $footnoteNumber++;
    }

    $languageRequirementFootnote = ++$footnoteNumber;
    $securityClearanceFootnote = ++$footnoteNumber;
@endphp

<h1>{{ $pool->display_name['display'] }}</h1>

@unless ($policyCompliance)
    @localized($pool->special_note)
        <h2>@lang('job_poster.label_special_note')</h2>
        @richtext($pool->special_note)
    @endlocalized
@endunless

@if (config('feature.job_poster_policy_compliance'))
    @php
        $isInternal = $pool->selection_scope
            ? $pool->selection_scope === SelectionScope::INTERNAL->name
            : $pool->area_of_selection === PoolAreaOfSelection::EMPLOYEES->name;
        $landClaimAgreements = $pool->land_claim_agreements ?? [];
        $areaOfSelectionScopeMsg = $pool->custom_area_of_selection ?? null;

        if ($pool->area_of_selection_scope === AreaOfSelectionScope::DEPARTMENT->name) {
            $areaOfSelectionScopeMsg = $pool->department?->area_of_selection ?? null;
        }

        if ($pool->area_of_selection_scope === AreaOfSelectionScope::NATIONAL->name) {
            $areaOfSelectionScopeMsg = ['localized' => __('job_poster.who_can_apply_section.national')];
        }
    @endphp

    <h2>@lang('job_poster.who_can_apply_section.title')</h2>
    <ul>
        <li>
            @if ($isInternal)
                @lang('job_poster.who_can_apply_section.internal')
            @else
                @lang('job_poster.who_can_apply_section.external')
            @endif
        </li>

        @localized($areaOfSelectionScopeMsg)
            <li>@richtext($areaOfSelectionScopeMsg)</li>
        @endlocalized

        <li>
            @if ($isInternal)
                @lang('job_poster.who_can_apply_section.internal_veterans', [
                    'url' => __('job_poster.who_can_apply_section.veterans_url'),
                ])
            @else
                @lang('job_poster.who_can_apply_section.external_veterans', [
                    'url' => __('job_poster.who_can_apply_section.veterans_url'),
                ])
            @endif
        </li>

        @if (in_array(LandClaimAgreements::YUKON->name, $landClaimAgreements))
            <li>@lang('job_poster.who_can_apply_section.yukon')</li>
        @endif

        @if (in_array(LandClaimAgreements::NUNAVUT->name, $landClaimAgreements))
            <li>@lang('job_poster.who_can_apply_section.nunavut')</li>
        @endif
    </ul>
@else
    @include('job_poster.partials.area_of_selection')
@endif
@include('job_poster.partials.employment_details')
@include('job_poster.partials.minimum_education')
@include('job_poster.partials.skill_requirements')
@include('job_poster.partials.about_role')
@include('job_poster.partials.more_information')

<hr />

<section aria-labelledby="footnotes">
    <h2 id="footnotes">@lang('footnote.heading')</h2>
    @include('job_poster.partials.salary_range')
    @include('job_poster.partials.deadline')
    @if ($policyCompliance)
        @include('job_poster.partials.position_duration')
        @if ($staffingMechanismFootnote)
            @include('job_poster.partials.staffing_mechanism')
        @endif
        @include('job_poster.partials.process_intent')
        @include('job_poster.partials.office_location')
        @if ($officePresenceFootnote)
            @include('job_poster.partials.office_presence')
        @endif
    @else
        @include('job_poster.partials.work_location')
    @endif
    @include('job_poster.partials.language_requirement')
    @include('job_poster.partials.security_clearance')
</section>
