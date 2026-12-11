@php
    $policyCompliance = config('feature.job_poster_policy_compliance');
    $languageRequirementFootnote = $policyCompliance ? 3 : 4;
    $securityClearanceFootnote = $policyCompliance ? 4 : 5;
@endphp

<h1>{{ $pool->display_name['display'] }}</h1>

@unless ($policyCompliance)
    @localized($pool->special_note)
        <h2>@lang('job_poster.label_special_note')</h2>
        @richtext($pool->special_note)
    @endlocalized
@endunless

@include('job_poster.partials.area_of_selection')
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
    @unless ($policyCompliance)
        @include('job_poster.partials.work_location')
    @endunless
    @include('job_poster.partials.language_requirement')
    @include('job_poster.partials.security_clearance')
</section>
