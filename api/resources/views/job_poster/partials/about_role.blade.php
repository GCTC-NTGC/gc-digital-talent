<h2>@lang('job_poster.about_role.title')</h2>

<h3>@lang('job_poster.about_role.label_your_impact')</h3>
@richtext($pool->your_impact)

<h3>@lang('job_poster.about_role.label_common_tasks')</h3>
@richtext($pool->key_tasks)

<h3>@lang('job_poster.about_role.label_about_us')</h3>
@richtext($pool->about_us)

@if ($policyCompliance)
    <h3>@lang('job_poster.about_role.label_additional_information')</h3>
    @richtext($pool->additional_information)
@endif
