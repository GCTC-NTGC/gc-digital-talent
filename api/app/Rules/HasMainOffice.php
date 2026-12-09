<?php

namespace App\Rules;

use App\Enums\ErrorCode;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Translation\PotentiallyTranslatedString;

class HasMainOffice implements ValidationRule
{
    public function __construct(private bool $required = false) {}

    /**
     * Run the validation rule.
     *
     * @param  Closure(string, ?string=): PotentiallyTranslatedString  $fail
     */
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_array($value)) {
            return;
        }

        $mainOffices = count(array_filter($value, fn ($location) => $location['isMainOffice'] ?? false));

        if ($mainOffices > 1) {
            $fail(ErrorCode::MULTIPLE_MAIN_OFFICES->name);
        }

        if ($this->required && $mainOffices === 0) {
            $fail(ErrorCode::MAIN_OFFICE_REQUIRED->name);
        }
    }
}
