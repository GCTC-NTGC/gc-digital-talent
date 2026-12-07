import omit from "lodash/omit";
import { useMemo } from "react";
import { Controller, useFormContext } from "react-hook-form";
import { useIntl } from "react-intl";

import { formMessages, getLocale } from "@gc-digital-talent/i18n";

import useFieldState from "../../hooks/useFieldState";
import useInputDescribedBy from "../../hooks/useInputDescribedBy";
import type { CommonInputProps, HTMLInputProps } from "../../types";
import Field from "../Field";
import { useRegisterFormLabel } from "../FormLabelsProvider";
import Multi from "./Multi";
import Single from "./Single";
import type { BaseProps, ComboboxValue } from "./types";
import {
  getErrorMessage,
  getMinMaxValue,
  getMultiDefaultValue,
  getSingleDefaultValue,
} from "./utils";

type BaseHTMLProps = Omit<HTMLInputProps, "ref" | "id" | "name">;

export interface ComboboxProps extends BaseHTMLProps, CommonInputProps {
  /** Array of available options */
  options: BaseProps["options"];
  /** Optional: Callback ran when the user types in the input */
  onSearch?: (term: string) => void;
  /** Optional: Callback ran with the new value when the user changes the selection */
  onSelectedChange?: (value: string[]) => void;
  /** Optional: Control the options through external search (API, etc.) */
  isExternalSearch?: BaseProps["isExternalSearch"];
  /** Button text to clear the current text from the input (optional) */
  clearLabel?: BaseProps["clearLabel"];
  /** Button text to toggle the options menu (optional) */
  toggleLabel?: BaseProps["toggleLabel"];
  /** Optional: Set if the options are being fetched */
  fetching?: BaseProps["fetching"];
  /** Optional: Total number available options (use for API driven where options is not the total length) */
  total?: BaseProps["total"];
  /** Optional: Accept multiple values (must be array type in form values) */
  isMulti?: boolean;
  /** Determine if it should sort options in alphanumeric ascending order */
  doNotSort?: boolean;
}

const Combobox = ({
  id,
  label,
  clearLabel,
  toggleLabel,
  name,
  context,
  contextColor,
  options,
  rules = {},
  readOnly,
  total,
  trackUnsaved = true,
  onSearch,
  onSelectedChange,
  fetching = false,
  isExternalSearch = false,
  isMulti = false,
  doNotSort = false,
  "aria-describedby": describedBy,
}: ComboboxProps) => {
  const intl = useIntl();
  const locale = getLocale(intl);
  const {
    watch,
    control,
    setValue,
    formState: { errors, defaultValues, isSubmitted },
  } = useFormContext<Record<string, ComboboxValue>>();
  useRegisterFormLabel(name, label);
  const fieldState = useFieldState(name || "", !trackUnsaved);
  const isInvalid = fieldState === "invalid";
  const isRequired = !!rules?.required;
  const defaultValue = defaultValues?.[name];
  const currentValue = watch(name);
  // Whether the form itself still holds a value. Unlike the resolved options
  // passed to the inputs below, this does not go empty just because a search
  // narrowed the available options.
  const rawValue = currentValue ?? defaultValue;
  const hasSelection = Array.isArray(rawValue) ? !!rawValue.length : !!rawValue;
  const [descriptionIds, ariaDescribedBy] = useInputDescribedBy({
    id,
    describedBy,
    show: {
      error: isInvalid,
      context,
    },
  });

  const inputProps: HTMLInputProps = {
    readOnly,
    "aria-describedby": ariaDescribedBy,
  };

  const sharedProps: BaseProps = {
    id,
    options,
    label,
    isRequired,
    inputProps,
    fetching,
    isExternalSearch,
    fieldState,
    total: total ?? options.length,
    clearLabel: clearLabel ?? intl.formatMessage(formMessages.resetCombobox),
    toggleLabel: toggleLabel ?? intl.formatMessage(formMessages.toggleCombobox),
  };

  const isMoreThanMin = (value: ComboboxValue) => {
    if (!rules.min || !value || !Array.isArray(value)) {
      return true;
    }

    const minValue = getMinMaxValue(rules.min);
    if (!minValue) return true;

    return value.length >= minValue || getErrorMessage(rules.min);
  };

  const isLessThanMax = (value: ComboboxValue) => {
    if (!rules.max || !value || !Array.isArray(value)) {
      return true;
    }

    const maxValue = getMinMaxValue(rules.max);
    if (!maxValue) return true;

    return value.length <= maxValue || getErrorMessage(rules.max);
  };

  const optionsModified = useMemo(() => {
    return doNotSort
      ? options
      : options.sort((a, b) => Intl.Collator(locale).compare(a.label, b.label));
  }, [doNotSort, locale, options]);

  return (
    <Field.Wrapper>
      <Controller
        control={control}
        name={name}
        rules={
          !isMulti
            ? rules
            : {
                ...omit(rules, "min", "max"),
                validate: {
                  isMoreThanMin,
                  isLessThanMax,
                },
              }
        }
        render={() =>
          isMulti ? (
            <Multi
              onInputChange={onSearch}
              hasSelection={hasSelection}
              onSelectedChange={(items) => {
                const newValue = items?.map((item) => String(item.value)) ?? [];
                setValue(name, newValue, {
                  shouldDirty: true,
                  shouldValidate: isSubmitted,
                });
                onSelectedChange?.(newValue);
              }}
              value={getMultiDefaultValue(
                optionsModified,
                defaultValue,
                currentValue,
              )}
              {...sharedProps}
            />
          ) : (
            <Single
              onInputChange={onSearch}
              hasSelection={hasSelection}
              onSelectedChange={(item) => {
                const newValue = item?.value ? String(item.value) : undefined;
                setValue(name, newValue, {
                  shouldDirty: true,
                  shouldValidate: isSubmitted,
                });
                onSelectedChange?.(newValue ? [newValue] : []);
              }}
              value={getSingleDefaultValue(
                optionsModified,
                Array.isArray(defaultValue)
                  ? defaultValue.join(", ")
                  : defaultValue,
                Array.isArray(currentValue)
                  ? currentValue.join(", ")
                  : currentValue,
              )}
              {...sharedProps}
            />
          )
        }
      />
      <Field.Descriptions
        ids={descriptionIds}
        {...{ errors, name, context, contextColor }}
      />
    </Field.Wrapper>
  );
};

export default Combobox;
