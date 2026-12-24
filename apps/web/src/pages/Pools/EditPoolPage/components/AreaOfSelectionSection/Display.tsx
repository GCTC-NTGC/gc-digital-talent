import { useIntl } from "react-intl";

import { RichTextRenderer, htmlToRichTextJSON } from "@gc-digital-talent/forms";
import type { EditPoolAreaOfSelectionFragment } from "@gc-digital-talent/graphql";
import { AreaOfSelectionScope } from "@gc-digital-talent/graphql";
import { commonMessages } from "@gc-digital-talent/i18n";
import { Ul } from "@gc-digital-talent/ui";

import ToggleForm from "~/components/ToggleForm/ToggleForm";

import type { DisplayProps } from "../../types";
import {
  advertisementScopeLegend,
  applicantScopeLegend,
  areaOfSelectionCriteriaLegend,
  customAreaOfSelectionLabel,
  employmentLengthLegend,
  employmentLengthMessages,
  exclusionReasonLabel,
  positionDurationLabels,
  positionDurationLegend,
  slidingAreaMessages,
  specifiedPeriodStaffingLegend,
  indeterminateStaffingLegend,
  atLevelOpportunityMessages,
} from "./utils";

const Display = ({ pool }: DisplayProps<EditPoolAreaOfSelectionFragment>) => {
  const intl = useIntl();
  const notProvided = intl.formatMessage(commonMessages.notProvided);
  const {
    selectionScope,
    areaOfSelectionScope,
    areaOfSelectionExclusionReason,
    areaOfSelectionCriteria,
    includesSlidingArea,
    customAreaOfSelection,
    positionDuration,
    specificStaffingType,
    indeterminateType,
    employmentLengthYears,
    employmentLengthMonths,
    atLevel,
  } = pool;

  const showAreaOfSelectionDetails =
    areaOfSelectionScope?.value === AreaOfSelectionScope.Exception ||
    areaOfSelectionScope?.value === AreaOfSelectionScope.Custom;

  const employmentLengthDisplay =
    employmentLengthYears != null || employmentLengthMonths != null
      ? [
          employmentLengthYears != null
            ? `${intl.formatNumber(employmentLengthYears)} ${intl.formatMessage(
                employmentLengthMessages.yearsLabelLowercase,
              )}`
            : null,
          employmentLengthMonths != null
            ? `${intl.formatNumber(
                employmentLengthMonths,
              )} ${intl.formatMessage(
                employmentLengthMessages.monthsLabelLowercase,
              )}`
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
      {areaOfSelectionExclusionReason && (
        <ToggleForm.FieldDisplay
          label={intl.formatMessage(exclusionReasonLabel)}
          className="xs:col-span-2"
        >
          {areaOfSelectionExclusionReason.label?.localized ?? notProvided}
        </ToggleForm.FieldDisplay>
      )}
      {showAreaOfSelectionDetails && (
        <>
          <ToggleForm.FieldDisplay
            hasError={!areaOfSelectionCriteria?.length}
            label={intl.formatMessage(areaOfSelectionCriteriaLegend)}
            className="xs:col-span-2"
          >
            {areaOfSelectionCriteria?.length ? (
              <Ul space="sm">
                {areaOfSelectionCriteria.map((criteria) => (
                  <li key={criteria.value}>{criteria.label?.localized}</li>
                ))}
              </Ul>
            ) : (
              notProvided
            )}
          </ToggleForm.FieldDisplay>
          <ToggleForm.FieldDisplay
            label={intl.formatMessage(slidingAreaMessages.legend)}
            className="xs:col-span-2"
          >
            {includesSlidingArea
              ? intl.formatMessage(commonMessages.yes)
              : intl.formatMessage(commonMessages.no)}
          </ToggleForm.FieldDisplay>
          <ToggleForm.FieldDisplay
            hasError={!customAreaOfSelection?.en}
            label={intl.formatMessage(customAreaOfSelectionLabel)}
            appendLanguageToLabel={"en"}
          >
            {customAreaOfSelection?.en ? (
              <RichTextRenderer
                node={htmlToRichTextJSON(customAreaOfSelection.en)}
              />
            ) : (
              notProvided
            )}
          </ToggleForm.FieldDisplay>
          <ToggleForm.FieldDisplay
            hasError={!customAreaOfSelection?.fr}
            label={intl.formatMessage(customAreaOfSelectionLabel)}
            appendLanguageToLabel={"fr"}
          >
            {customAreaOfSelection?.fr ? (
              <RichTextRenderer
                node={htmlToRichTextJSON(customAreaOfSelection.fr)}
              />
            ) : (
              notProvided
            )}
          </ToggleForm.FieldDisplay>
        </>
      )}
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
      {atLevel && (
        <ToggleForm.FieldDisplay
          label={intl.formatMessage(atLevelOpportunityMessages.legend)}
          className="xs:col-span-2"
        >
          {intl.formatMessage(atLevelOpportunityMessages.option)}
        </ToggleForm.FieldDisplay>
      )}
    </div>
  );
};

export default Display;
