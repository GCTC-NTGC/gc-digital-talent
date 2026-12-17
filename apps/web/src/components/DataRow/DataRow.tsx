import type { ReactNode } from "react";
import { twMerge } from "tailwind-merge";

import { Separator } from "@gc-digital-talent/ui";

interface DataRowProps {
  label: string;
  value: ReactNode;
  suffix?: ReactNode;
  hideSeparator?: boolean;
  className?: string;
}

const DataRow = ({
  label,
  value,
  suffix,
  className,
  hideSeparator = false,
}: DataRowProps) => (
  <>
    {!hideSeparator && <Separator space="sm" />}
    <div
      className={twMerge(
        "flex flex-col items-start gap-1.5 xs:flex-row xs:items-center",
        className,
      )}
    >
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
