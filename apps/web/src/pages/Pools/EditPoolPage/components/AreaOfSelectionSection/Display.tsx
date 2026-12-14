import { useIntl } from "react-intl";

import type { CheckboxOption } from "@gc-digital-talent/forms";
import type { EditPoolAreaOfSelectionFragment } from "@gc-digital-talent/graphql";
import { commonMessages } from "@gc-digital-talent/i18n";
import { Ul } from "@gc-digital-talent/ui";

import BoolCheckIcon from "~/components/BoolCheckIcon/BoolCheckIcon";
import ToggleForm from "~/components/ToggleForm/ToggleForm";

import type { DisplayProps } from "../../types";
import {
  advertisementScopeLegend,
  applicantScopeLegend,
  areaOfSelectionCriteriaLegend,
  employmentLengthLegend,
  employmentLengthMessages,
  indeterminateStaffingLegend,
  positionDurationLegend,
  specifiedPeriodStaffingLegend,
} from "./utils";

const Display = ({
  pool,
  positionDurationItems,
  indeterminateTypeItems,
  specificStaffingItems,
}: DisplayProps<EditPoolAreaOfSelectionFragment> & {
  positionDurationItems: CheckboxOption[];
  indeterminateTypeItems: CheckboxOption[];
  specificStaffingItems: CheckboxOption[];
}) => {
  const intl = useIntl();
  const notProvided = intl.formatMessage(commonMessages.notProvided);
  const {
    selectionScope,
    areaOfSelectionScope,
    areaOfSelectionCriteria,
    positionDuration,
    specificStaffingType,
    indeterminateType,
    employmentLengthYears,
    employmentLengthMonths,
  } = pool;

  const selectedLabel = intl.formatMessage({
    defaultMessage: "Selected",
    id: "W9zlhl",
    description: "Label when an item is selected",
  });
  const notSelectedLabel = intl.formatMessage(commonMessages.notSelected);

  const criteriaDisplay = areaOfSelectionCriteria?.length
    ? areaOfSelectionCriteria
        .map((criteria) => criteria.label?.localized)
        .filter(Boolean)
        .join(", ")
    : notProvided;

  const selectedPositionDurations =
    positionDuration?.map((duration) => String(duration.value)) ?? [];
  const selectedIndeterminateTypes =
    indeterminateType?.map((type) => String(type.value)) ?? [];
  const selectedSpecificStaffingTypes =
    specificStaffingType?.map((type) => String(type.value)) ?? [];

  const selectionList = (items: CheckboxOption[], selectedValues: string[]) => (
    <Ul unStyled space="md">
      {items.map((item) => (
        <li key={String(item.value)}>
          <BoolCheckIcon
            value={selectedValues.includes(String(item.value))}
            trueLabel={selectedLabel}
            falseLabel={notSelectedLabel}
          >
            {item.label}
          </BoolCheckIcon>
        </li>
      ))}
    </Ul>
  );

  const employmentLengthDisplay =
    employmentLengthYears != null || employmentLengthMonths != null
      ? [
          employmentLengthYears != null
            ? `${intl.formatNumber(employmentLengthYears)} ${intl.formatMessage(
                employmentLengthMessages.yearsLabel,
              )}`
            : null,
          employmentLengthMonths != null
            ? `${intl.formatNumber(
                employmentLengthMonths,
              )} ${intl.formatMessage(employmentLengthMessages.monthsLabel)}`
            : null,
        ]
          .filter(Boolean)
          .join(", ")
      : notProvided;

  return (
    <div className="grid gap-6">
      <ToggleForm.FieldDisplay
        hasError={!selectionScope}
        label={intl.formatMessage(advertisementScopeLegend)}
      >
        {selectionScope?.label?.localized ?? notProvided}
      </ToggleForm.FieldDisplay>
      <ToggleForm.FieldDisplay
        hasError={!areaOfSelectionScope}
        label={intl.formatMessage(applicantScopeLegend)}
      >
        {areaOfSelectionScope?.label?.localized ?? notProvided}
      </ToggleForm.FieldDisplay>
      <ToggleForm.FieldDisplay
        label={intl.formatMessage(areaOfSelectionCriteriaLegend)}
      >
        {criteriaDisplay}
      </ToggleForm.FieldDisplay>
      <ToggleForm.FieldDisplay
        hasError={!positionDuration?.length}
        label={intl.formatMessage(positionDurationLegend)}
      >
        {selectionList(positionDurationItems, selectedPositionDurations)}
      </ToggleForm.FieldDisplay>
      <ToggleForm.FieldDisplay
        label={intl.formatMessage(indeterminateStaffingLegend)}
      >
        {selectionList(indeterminateTypeItems, selectedIndeterminateTypes)}
      </ToggleForm.FieldDisplay>
      <ToggleForm.FieldDisplay
        label={intl.formatMessage(specifiedPeriodStaffingLegend)}
      >
        {selectionList(specificStaffingItems, selectedSpecificStaffingTypes)}
      </ToggleForm.FieldDisplay>
      <ToggleForm.FieldDisplay
        label={intl.formatMessage(employmentLengthLegend)}
      >
        {employmentLengthDisplay}
      </ToggleForm.FieldDisplay>
    </div>
  );
};

export default Display;
