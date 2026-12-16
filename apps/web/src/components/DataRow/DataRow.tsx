import type { ReactNode } from "react";
import { tv } from "tailwind-variants";

import { Separator } from "@gc-digital-talent/ui";

const dataRow = tv({
  base: "flex flex-col items-start gap-1.5 xs:flex-row",
  variants: {
    alignToTop: {
      true: "xs:items-baseline",
      false: "xs:items-center",
    },
  },
});

interface DataRowProps {
  label: string;
  value: ReactNode;
  suffix?: ReactNode;
  hideSeparator?: boolean;
  alignToTop?: boolean;
}

const DataRow = ({
  label,
  value,
  suffix,
  className,
  hideSeparator = false,
  alignToTop = false,
}: DataRowProps) => (
  <>
    {!hideSeparator && <Separator space="sm" />}
    <div className={dataRow({ alignToTop })}>
      <div className="shrink-0">
        <span className="font-bold">{label}</span>
      </div>
      <span className="flex items-center gap-x-1.5">
        <span>{value}</span>
        {suffix}
      </span>
    </div>
  </>
);

export default DataRow;
