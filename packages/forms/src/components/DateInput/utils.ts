import { format } from "date-fns/format";
import { getDaysInMonth } from "date-fns/getDaysInMonth";
import type { IntlShape } from "react-intl";

import { formDateStringToDate } from "@gc-digital-talent/date-helpers";
import { dateMessages } from "@gc-digital-talent/i18n";

import type { DateSegment, SegmentObject, RoundingMethod } from "./types";
import { DATE_SEGMENT } from "./types";

/**
 * Split the form value into each segment
 *
 * @param value string|undefined  The inputs value
 * @returns SegmentObject         An object that contains keys for each segment
 */
export const splitSegments = (value?: string): SegmentObject => {
  if (!value) {
    return {};
  }

  const [year, month, day] = value.split("-");

  return {
    year,
    month,
    day,
  };
};

/**
 * Different values used to compute a
 * final segment value
 */
interface ComputedSegmentValues {
  // The new value (if we are updating this segment)
  new: string | null;
  // The current value if it exists
  current?: string;
  // A default value to set if the others do not exist
  default: string;
}

interface GetComputedSegmentValueArgs {
  values: ComputedSegmentValues;
  // If this specific segment is being shown
  show: boolean;
}

type GetComputedSegmentValue = (args: GetComputedSegmentValueArgs) => string;

/**
 * Get a value of a specific segment
 *
 * Computes the value based on the current state of
 * the input
 *
 * @param args GetComputedSegmentValueArgs
 * @returns string
 */
const getComputedSegmentValue: GetComputedSegmentValue = ({ values, show }) => {
  if (values.new !== null) {
    return values.new;
  }

  if (!show || values.current) {
    return values.current ?? values.default;
  }

  return "";
};

interface SetComputedValueArgs {
  // The full initial value
  initialValue?: string;
  show: DateSegment[];
  segment: DateSegment;
  value: string | null;
  round?: RoundingMethod;
}

type SetComputedValueFunc = (args: SetComputedValueArgs) => string | undefined;

/**
 * Sets a segment value, updating the entire date
 *
 * @param args  SetComputedValueArgs
 * @returns string
 */
export const setComputedValue: SetComputedValueFunc = ({
  initialValue,
  value,
  segment,
  show,
  round,
}) => {
  const { year, month, day } = splitSegments(initialValue);

  const defaultYear = format(new Date(), "yyyy");
  const newYear = getComputedSegmentValue({
    values: {
      new: segment === DATE_SEGMENT.Year ? value : null,
      current: year,
      default: defaultYear,
    },
    show: show.includes(DATE_SEGMENT.Year),
  });

  let currentMonth = month;
  if (!show.includes(DATE_SEGMENT.Month) && round) {
    currentMonth = round === "ceil" ? "12" : "01";
  }
  const newMonth = getComputedSegmentValue({
    values: {
      new: segment === DATE_SEGMENT.Month ? value : null,
      current: currentMonth,
      default: "01",
    },
    show: show.includes(DATE_SEGMENT.Month),
  });

  let currentDay = day;
  if (!show.includes(DATE_SEGMENT.Day) && round) {
    if (round === "ceil") {
      const currentDate = formDateStringToDate(
        `${newYear || defaultYear}-${newMonth}-01`,
      );
      currentDay = String(getDaysInMonth(currentDate));
    } else {
      currentDay = "01";
    }
  }
  const newDay = getComputedSegmentValue({
    values: {
      new: segment === DATE_SEGMENT.Day ? value : null,
      current: currentDay,
      default: "01",
    },
    show: show.includes(DATE_SEGMENT.Day),
  });

  const hasShownValue =
    (show.includes(DATE_SEGMENT.Year) && !!newYear) ||
    (show.includes(DATE_SEGMENT.Month) && !!newMonth) ||
    (show.includes(DATE_SEGMENT.Day) && !!newDay);

  if (!hasShownValue) {
    return "";
  }

  return [newYear, newMonth, newDay].join("-");
};

/**
 * Get the column span attribute for the month
 * select input based on what other items are
 * being shown to the user
 *
 * @param show  Array<DateSegment>
 * @returns Record<string, string>
 */
export const getMonthSpan = (show: DateSegment[]): string => {
  let monthSpan = "xs:col-start-2 xs:col-span-1";
  if (!show.includes(DATE_SEGMENT.Year)) {
    monthSpan = "xs:col-start-1 xs:col-span-2";
  }
  if (!show.includes(DATE_SEGMENT.Day)) {
    monthSpan = "xs:col-start-2 xs:col-span-2";
  }
  if (!show.includes(DATE_SEGMENT.Day) && !show.includes(DATE_SEGMENT.Year)) {
    monthSpan = "xs:col-start-1 xs:col-span-3";
  }

  return monthSpan;
};

/**
 * Array of the names of the months
 * in order (used by the month select)
 *
 * @param intl IntlShape
 * @returns Array<string>
 */
export const getMonthOptions = (intl: IntlShape) => [
  intl.formatMessage(dateMessages.january),
  intl.formatMessage(dateMessages.february),
  intl.formatMessage(dateMessages.march),
  intl.formatMessage(dateMessages.april),
  intl.formatMessage(dateMessages.may),
  intl.formatMessage(dateMessages.june),
  intl.formatMessage(dateMessages.july),
  intl.formatMessage(dateMessages.august),
  intl.formatMessage(dateMessages.september),
  intl.formatMessage(dateMessages.october),
  intl.formatMessage(dateMessages.november),
  intl.formatMessage(dateMessages.december),
];
