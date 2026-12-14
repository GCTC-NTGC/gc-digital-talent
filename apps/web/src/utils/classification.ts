import uniqBy from "lodash/uniqBy";
import type { IntlShape } from "react-intl";

import type { LocalizedString } from "@gc-digital-talent/graphql";
import { commonMessages, localizeSalaryRange } from "@gc-digital-talent/i18n";

import { splitAndJoin } from "./nameUtils";

export interface ClassificationSalary {
  minSalary?: number | null;
  maxSalary?: number | null;
}

/**
 * Get the salary range of a classification
 * @param locale
 * @param classification
 * @returns
 */
export const getSalaryRange = (
  locale: string,
  classification?: ClassificationSalary | null,
) => {
  if (!classification) return null;

  return localizeSalaryRange(
    classification.minSalary,
    classification.maxSalary,
    locale,
  );
};

export interface ClassificationGroupOption {
  group: string;
  name?: LocalizedString | null;
}

/**
 * Get classification group options
 */
export const getGroupOptions = (
  classifications: ClassificationGroupOption[],
  intl: IntlShape,
) => {
  const classGroupsWithDupes: {
    label: string;
    ariaLabel: string;
  }[] = classifications.map((classification) => {
    return {
      label:
        classification.group ??
        intl.formatMessage({
          defaultMessage: "Error: classification group not found.",
          id: "YA/7nb",
          description: "Error message if classification group is not defined.",
        }),
      ariaLabel: `${
        classification.name?.localized ??
        intl.formatMessage(commonMessages.notAvailable)
      } ${splitAndJoin(classification.group)}`,
    };
  });
  const noDupes = uniqBy(classGroupsWithDupes, "label");
  return noDupes.map(({ label, ariaLabel }) => {
    return {
      value: label,
      label,
      ariaLabel,
    };
  });
};

export interface ClassificationLevelOption {
  group: string;
  level: number;
}

/**
 * Generate a level options based on the
 * currently selected group
 *
 * @param classifications
 * @param groupSelection
 * @returns
 */
export const getLevelOptions = (
  classifications: ClassificationLevelOption[],
  groupSelection?: string | null,
) =>
  classifications
    .filter((x) => x.group === groupSelection)
    .map((iterator) => {
      return {
        value: iterator.level,
        label: iterator.level.toString(),
      };
    });
