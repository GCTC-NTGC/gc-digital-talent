import CheckIcon from "@heroicons/react/24/outline/CheckIcon";
import MinusIcon from "@heroicons/react/24/outline/MinusIcon";
import type { ButtonHTMLAttributes, MouseEventHandler, Ref } from "react";
import { useIntl } from "react-intl";
import type { VariantProps } from "tailwind-variants";
import { tv } from "tailwind-variants";

import { formMessages } from "@gc-digital-talent/i18n";
import type { IconType } from "@gc-digital-talent/ui";

const checkBtn = tv({
  slots: {
    btn: "inline-flex cursor-pointer rounded-md border-none bg-transparent p-1.5",
    icon: "rounded-md border bg-white p-0.5 dark:bg-gray-600",
  },
  variants: {
    color: {
      black: {
        btn: "text-black hover:bg-black/25 dark:text-white dark:hover:bg-white/25",
        icon: "border-black dark:border-white",
      },

      white: {
        btn: "text-gray-600 hover:bg-white/25 dark:text-gray-200 dark:hover:bg-gray-700/25",
        icon: "border-gray-100 dark:border-gray-700",
      },
    },
  },
});

type CheckButtonVariants = VariantProps<typeof checkBtn>;

// NOTE: Extra button props are passed through so it can be used
// as a `render` element by Base UI (e.g. Toolbar.Button)
export interface CheckButtonProps
  extends
    CheckButtonVariants,
    Omit<
      ButtonHTMLAttributes<HTMLButtonElement>,
      "color" | "onClick" | "children"
    > {
  ref?: Ref<HTMLButtonElement | null>;
  checked: boolean;
  label: string;
  indeterminate?: boolean;
  onToggle: () => void;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  className?: string;
}

const CheckButton = ({
  ref,
  checked,
  label,
  onToggle,
  onClick,
  indeterminate = false,
  color = "black",
  className,
  ...rest
}: CheckButtonProps) => {
  const intl = useIntl();
  const { btn, icon: iconStyles } = checkBtn({ color });

  // NOTE: Not redundant
  // oxlint-disable-next-line typescript/no-redundant-type-constituents
  let Icon: string | IconType = "span";
  let ariaChecked: ButtonHTMLAttributes<HTMLButtonElement>["aria-checked"] =
    "false";
  if (indeterminate) {
    ariaChecked = "mixed";
    Icon = MinusIcon;
  }
  if (checked) {
    Icon = CheckIcon;
    ariaChecked = "true";
  }

  return (
    <button
      ref={ref}
      type="button"
      {...rest}
      onClick={(event) => {
        onClick?.(event);
        onToggle();
      }}
      className={btn({ class: className })}
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
      role="checkbox"
      aria-checked={ariaChecked}
    >
      <span className="sr-only">
        {checked
          ? intl.formatMessage(formMessages.deselectCheck, { label })
          : intl.formatMessage(formMessages.selectCheck, { label })}
      </span>
      <span className={iconStyles()}>
        <Icon className="block size-3 stroke-3" />
      </span>
    </button>
  );
};

export default CheckButton;
