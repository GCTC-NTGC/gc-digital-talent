<x-footnote-item :heading="__('job_poster.office_presence.title')" :id="$officePresenceFootnote">
    <p>@lang('job_poster.office_presence.paragraph_1')</p>
    <p>
        @lang('job_poster.office_presence.remote', [
            'url' => __('job_poster.office_presence.prescribed_presence_url'),
        ])
    </p>
    <p>
        @lang('job_poster.office_presence.hybrid', [
            'url' => __('job_poster.office_presence.prescribed_presence_url'),
        ])
    </p>
    <p>@lang('job_poster.office_presence.on_site')</p>
    <p>@lang('job_poster.office_presence.accommodation')</p>
    <p>
        @lang('job_poster.office_presence.more_information', [
            'url-1' => __('job_poster.office_presence.more_information_url_1'),
            'url-2' => __('job_poster.office_presence.more_information_url_2'),
        ])
    </p>
</x-footnote-item>
