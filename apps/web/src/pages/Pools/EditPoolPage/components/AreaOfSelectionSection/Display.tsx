import { useIntl } from "react-intl";

import type { EditPoolAreaOfSelectionFragment } from "@gc-digital-talent/graphql";
import { commonMessages } from "@gc-digital-talent/i18n";
import { Ul } from "@gc-digital-talent/ui";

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
        className="xs:col-span-2"
      >
        {positionDuration?.length ? (
          <Ul space="sm">
            {positionDuration.map((duration) => (
              <li key={duration.value}>
                {intl.formatMessage(positionDurationLabels[duration.value])}
              </li>
            ))}
          </Ul>
        ) : (
          notProvided
        )}
      </ToggleForm.FieldDisplay>
      <ToggleForm.FieldDisplay
        label={intl.formatMessage(specifiedPeriodStaffingLegend)}
        className="xs:col-span-2"
      >
        {specificStaffingType?.length ? (
          <Ul space="sm">
            {specificStaffingType.map((type) => (
              <li key={type.value}>{type.label?.localized}</li>
            ))}
          </Ul>
        ) : (
          notProvided
        )}
      </ToggleForm.FieldDisplay>
      <ToggleForm.FieldDisplay
        label={intl.formatMessage(indeterminateStaffingLegend)}
        className="xs:col-span-2"
      >
        {indeterminateType?.length ? (
          <Ul space="sm">
            {indeterminateType.map((type) => (
              <li key={type.value}>{type.label?.localized}</li>
            ))}
          </Ul>
        ) : (
          notProvided
        )}
      </ToggleForm.FieldDisplay>
      <ToggleForm.FieldDisplay
        label={intl.formatMessage(employmentLengthLegend)}
        className="xs:col-span-2"
      >
        {employmentLengthDisplay}
      </ToggleForm.FieldDisplay>
    </div>
  );
};

export default Display;
