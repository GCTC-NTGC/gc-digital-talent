<x-footnote-item :heading="__('job_poster.office_location.title')" :id="$officeLocationFootnote">
    <p>
        @lang('job_poster.office_location.office_location', [
            'url' => __('job_poster.office_location.office_location_url'),
        ])
    </p>
    <p>@lang('job_poster.office_location.various_locations')</p>
    <p>@lang('job_poster.office_location.yukon')</p>
    <p>@lang('job_poster.office_location.nunavut')</p>
</x-footnote-item>
