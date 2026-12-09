<?php

namespace App\Providers;

use App\Support\BladeHelpers;
use Illuminate\Support\Facades\Blade;
use Illuminate\Support\ServiceProvider;

class BladeServiceProvider extends ServiceProvider
{
    public function boot()
    {
        // Check for localized fields existence in blade
        Blade::if('localized', BladeHelpers::hasLocalized(...));

        // Handle localized strings in blade templates
        Blade::stringable('iterable', BladeHelpers::renderLocalized(...));

        // Echo a localized rich text field as sanitized HTML in blade
        Blade::directive('richtext', fn (string $expression) => "<?php echo \App\Support\BladeHelpers::renderRichText($expression); ?>");

        // Echo the localized label of an enum value in blade
        Blade::directive('enum', fn (string $expression) => "<?php echo \App\Support\BladeHelpers::renderEnum($expression); ?>");

        // Echo the localized labels of a list of enum values in blade
        Blade::directive('enums', fn (string $expression) => "<?php echo \App\Support\BladeHelpers::renderEnums($expression); ?>");
    }
}
