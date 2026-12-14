import { useIntl } from "react-intl";

import type { EditPoolAreaOfSelectionFragment } from "@gc-digital-talent/graphql";
import { commonMessages } from "@gc-digital-talent/i18n";

import ToggleForm from "~/components/ToggleForm/ToggleForm";

import type { DisplayProps } from "../../types";
import {
  advertisementScopeLegend,
  applicantScopeLegend,
  employmentLengthLegend,
  employmentLengthMessages,
  positionDurationLabels,
  positionDurationLegend,
  specifiedPeriodStaffingLegend,
  indeterminateStaffingLegend,
} from "./utils";

const Display = ({ pool }: DisplayProps<EditPoolAreaOfSelectionFragment>) => {
  const intl = useIntl();
  const notProvided = intl.formatMessage(commonMessages.notProvided);
  const {
    selectionScope,
    areaOfSelectionScope,
    positionDuration,
    specificStaffingType,
    indeterminateType,
    employmentLengthYears,
    employmentLengthMonths,
  } = pool;

  const positionDurationDisplay = positionDuration?.length
    ? positionDuration
        .map((duration) =>
          intl.formatMessage(positionDurationLabels[duration.value]),
        )
        .join(", ")
    : notProvided;

  const specificStaffingDisplay = specificStaffingType?.length
    ? specificStaffingType
        .map((type) => type.label?.localized)
        .filter(Boolean)
        .join(", ")
    : notProvided;

  const indeterminateDisplay = indeterminateType?.length
    ? indeterminateType
        .map((type) => type.label?.localized)
        .filter(Boolean)
        .join(", ")
    : notProvided;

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
    <div className="grid gap-6 xs:grid-cols-2">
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
        hasError={!positionDuration?.length}
        label={intl.formatMessage(positionDurationLegend)}
      >
        {positionDurationDisplay}
      </ToggleForm.FieldDisplay>
      <ToggleForm.FieldDisplay
        label={intl.formatMessage(specifiedPeriodStaffingLegend)}
      >
        {specificStaffingDisplay}
      </ToggleForm.FieldDisplay>
      <ToggleForm.FieldDisplay
        label={intl.formatMessage(indeterminateStaffingLegend)}
      >
        {indeterminateDisplay}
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
