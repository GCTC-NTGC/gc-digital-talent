<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Feature flags
    |--------------------------------------------------------------------------
    |
    | Toggles for turning features on and off. Each flag is read from a
    | FEATURE_* environment variable and defaults to off (false) when unset.
    | Access a flag with config('feature.<flag_name>').
    |
    */

    'auth_in_app_migration' => (bool) env('FEATURE_AUTH_IN_APP_MIGRATION', false),
    'job_poster_policy_compliance' => (bool) env('FEATURE_JOB_POSTER_POLICY_COMPLIANCE', false),

    // this flag covers adding, managing, and firing job alerts
    'job_alerts_2' => (bool) env('FEATURE_JOB_ALERTS_2', false),

];
