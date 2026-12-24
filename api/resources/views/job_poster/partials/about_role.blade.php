<h2>@lang('job_poster.about_role.title')</h2>

<h3>@lang('job_poster.about_role.label_your_impact')</h3>
@richtext($pool->your_impact)

<h3>@lang('job_poster.about_role.label_common_tasks')</h3>
@richtext($pool->key_tasks)

@localized($pool->about_us)
    <h3>@lang('job_poster.about_role.label_about_us')</h3>
    @richtext($pool->about_us)
@endlocalized

@if ($policyCompliance)
    @localized($pool->additional_information)
        <h3>@lang('job_poster.about_role.label_additional_information')</h3>
        @richtext($pool->additional_information)
    @endlocalized
@endif
