import { useCombobox } from "downshift";
import isEqual from "lodash/isEqual";
import { useState, useRef, useMemo, useEffect } from "react";

import Field from "../Field";
import Input from "./Input";
import Menu from "./Menu";
import type { BaseProps, Option } from "./types";
import { comboboxInput, getSingleFilteredItems, itemToString } from "./utils";

interface SingleProps extends BaseProps {
  onSelectedChange: (item: Option | null) => void;
  onInputChange?: (value: string) => void;
  /** Initial value */
  value?: Option;
  hasSelection?: boolean;
}

const Single = ({
  id,
  options,
  label,
  clearLabel,
  toggleLabel,
  value,
  onSelectedChange,
  onInputChange,
  hasSelection = false,
  inputProps,
  total,
  fieldState,
  isExternalSearch = false,
  fetching = false,
  isRequired = false,
}: SingleProps) => {
  const [previousOptions, setPreviousOptions] = useState<Option[]>(options);
  const [available, setAvailable] = useState<Option[]>(options);
  const [previousValue, setPreviousValue] = useState<Option | undefined>(value);
  const inputRef = useRef<HTMLInputElement | null>(null);
  // Note: Pattern comes from https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes
  if (!isEqual(options, previousOptions)) {
    setAvailable(options);
    setPreviousOptions(options);
  }
  const items = useMemo(
    () => (isExternalSearch ? options : available),
    [available, isExternalSearch, options],
  );

  const {
    isOpen,
    getLabelProps,
    getMenuProps,
    getInputProps,
    getToggleButtonProps,
    highlightedIndex,
    getItemProps,
    selectItem,
    inputValue,
    selectedItem,
  } = useCombobox({
    inputId: id,
    labelId: `${id}-label`,
    items,
    initialSelectedItem: value,
    itemToString,
    onInputValueChange({
      inputValue: newInputValue,
      selectedItem: newSelectedItem,
    }) {
      if (!isExternalSearch) {
        setAvailable(
          getSingleFilteredItems({
            options,
            selected: newSelectedItem,
            query: newInputValue ?? "",
          }),
        );
      }
      if (onInputChange) {
        onInputChange(newInputValue ?? "");
      }
    },
    onSelectedItemChange({ selectedItem: newSelectedItem }) {
      const newItem =
        newSelectedItem?.value === selectedItem?.value ? null : newSelectedItem;
      onSelectedChange(newItem ?? null);
    },
  });

  // Select the value once the options load and resolve it
  if (value && !selectedItem && !isEqual(value, previousValue)) {
    setPreviousValue(value);
    selectItem(value);
  }

  // oxlint-disable-next-line react/refs -- downshift's prop getter needs the ref to wire up the input; it is not read during render
  const downshiftInputProps = getInputProps({ ref: inputRef });

  const handleClear = () => {
    selectItem(null);
    inputRef?.current?.focus();
  };

  useEffect(() => {
    if (!hasSelection) {
      selectItem(null);
    }
  }, [selectItem, hasSelection]);

  return (
    <>
      <Field.Label {...getLabelProps()} required={isRequired}>
        {label}
      </Field.Label>
      <div className="relative w-full">
        <Input.Wrapper>
          <Input.Search />
          <input
            {...inputProps}
            {...downshiftInputProps}
            className={comboboxInput({
              state: fieldState,
              hasSelectedItems: inputValue.length > 0,
            })}
          />
          <Input.Actions>
            {inputValue.length ? (
              <>
                <Input.Clear
                  tabIndex={-1}
                  aria-label={clearLabel}
                  onClick={handleClear}
                />
                <Input.Separator />
              </>
            ) : null}
            <Input.Toggle
              isOpen={isOpen}
              aria-label={toggleLabel}
              {...getToggleButtonProps()}
            />
          </Input.Actions>
        </Input.Wrapper>
        <Menu.Wrapper isOpen={isOpen}>
          <Menu.Available total={total} count={items.length} />
          {fetching || !items.length ? (
            <Menu.Empty fetching={fetching} />
          ) : null}
          <Menu.List {...getMenuProps()} isOpen={isOpen}>
            {items.map((item, index) => (
              <Menu.Item
                key={`${item.value}${index}`}
                active={highlightedIndex === index}
                selected={selectedItem?.value === item.value}
                {...getItemProps({ item, index })}
              >
                {item.label}
              </Menu.Item>
            ))}
          </Menu.List>
        </Menu.Wrapper>
      </div>
    </>
  );
};

export default Single;
