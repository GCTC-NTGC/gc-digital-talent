import CheckCircleIcon from "@heroicons/react/20/solid/CheckCircleIcon";
import XCircleIcon from "@heroicons/react/20/solid/XCircleIcon";
import type { MessageDescriptor } from "react-intl";
import { useIntl } from "react-intl";

import { useFeatureFlags } from "@gc-digital-talent/env";
import type { EditPoolNameFragment } from "@gc-digital-talent/graphql";
import {
  PoolAreaOfSelection,
  PoolSelectionLimitation,
} from "@gc-digital-talent/graphql";
import { localizedString, commonMessages } from "@gc-digital-talent/i18n";

import ToggleForm from "~/components/ToggleForm/ToggleForm";
import processMessages from "~/messages/processMessages";

import type { DisplayProps } from "../../types";
import CitizensNote from "./CitizensNote";
import type { SelectionLimitationDefinition } from "./PoolNameSection";

const Display = ({
  pool,
  possibleEmployeeLimitations,
}: DisplayProps<EditPoolNameFragment> & {
  possibleEmployeeLimitations: SelectionLimitationDefinition[];
}) => {
  const intl = useIntl();
  const { jobPosterPolicyCompliance } = useFeatureFlags();
  const notProvided = intl.formatMessage(commonMessages.notProvided);
  const {
    areaOfSelection,
    selectionLimitations: poolSelectionLimitations,
    classification,
    department,
    workStream,
    name,
    opportunityLength,
    isHidden,
  } = pool;

  let selectionLimitationLabelMessage: MessageDescriptor =
    commonMessages.notProvided;
  switch (areaOfSelection?.value) {
    case PoolAreaOfSelection.Employees:
      selectionLimitationLabelMessage =
        processMessages.selectionLimitationsEmployee;
      break;
    case PoolAreaOfSelection.Public:
      selectionLimitationLabelMessage =
        processMessages.selectionLimitationsPublic;
      break;
  }

  const poolSelectionLimitationValues =
    poolSelectionLimitations?.map((l) => l.value) ?? [];

  return (
    <>
      <div className="mb-6 grid gap-6 xs:grid-cols-2">
        {!jobPosterPolicyCompliance && (
          <>
            <ToggleForm.FieldDisplay
              className="xs:col-span-2"
              hasError={!areaOfSelection}
              label={intl.formatMessage(processMessages.areaOfSelection)}
            >
              {localizedString(areaOfSelection?.label, {
                intl,
                fallback: commonMessages.notProvided,
              })}
            </ToggleForm.FieldDisplay>
            {areaOfSelection && possibleEmployeeLimitations.length > 0 ? (
              <ToggleForm.FieldDisplay
                className="xs:col-span-2"
                label={intl.formatMessage(selectionLimitationLabelMessage)}
              >
                <div className="mt-1.5 flex flex-col gap-1.5">
                  {possibleEmployeeLimitations?.map(
                    (singleSelectionLimitation) => {
                      return (
                        <div
                          key={singleSelectionLimitation.value}
                          className="flex items-center gap-1.5"
                        >
                          {poolSelectionLimitationValues.includes(
                            singleSelectionLimitation.value,
                          ) ? (
                            <CheckCircleIcon
                              className="h-4.5 text-success dark:text-success-200"
                              aria-hidden="false"
                              aria-label={intl.formatMessage({
                                defaultMessage: "Selected",
                                id: "W9zlhl",
                                description: "Label when an item is selected",
                              })}
                            />
                          ) : (
                            <XCircleIcon
                              className="size-4.5 text-gray-600 dark:text-gray-200"
                              aria-hidden="false"
                              aria-label={intl.formatMessage(
                                commonMessages.notSelected,
                              )}
                            />
                          )}
                          {intl.formatMessage(singleSelectionLimitation.label)}
                        </div>
                      );
                    },
                  )}
                </div>
              </ToggleForm.FieldDisplay>
            ) : null}
          </>
        )}
        {!jobPosterPolicyCompliance &&
        poolSelectionLimitationValues.includes(
          PoolSelectionLimitation.CanadianCitizens,
        ) ? (
          <CitizensNote />
        ) : null}
        <ToggleForm.FieldDisplay
          hasError={!classification}
          label={intl.formatMessage(processMessages.classification)}
        >
          {classification?.displayName ?? notProvided}
        </ToggleForm.FieldDisplay>
        <ToggleForm.FieldDisplay
          hasError={!workStream}
          label={intl.formatMessage(processMessages.stream)}
        >
          {localizedString(workStream?.name, { intl })}
        </ToggleForm.FieldDisplay>
        <ToggleForm.FieldDisplay
          hasError={!name?.en}
          label={intl.formatMessage({
            defaultMessage: "Job title",
            id: "HBuWZ0",
            description: "Title for job title for a position",
          })}
          appendLanguageToLabel={"en"}
        >
          {name?.en ?? notProvided}
        </ToggleForm.FieldDisplay>
        <ToggleForm.FieldDisplay
          hasError={!name?.fr}
          label={intl.formatMessage({
            defaultMessage: "Job title",
            id: "HBuWZ0",
            description: "Title for job title for a position",
          })}
          appendLanguageToLabel={"fr"}
        >
          {name?.fr ?? notProvided}
        </ToggleForm.FieldDisplay>
      </div>
      <div className="mb-6 grid gap-6">
        <ToggleForm.FieldDisplay
          hasError={!department}
          label={intl.formatMessage(commonMessages.department)}
        >
          {department
            ? localizedString(department.name, { intl })
            : notProvided}
        </ToggleForm.FieldDisplay>
        {!jobPosterPolicyCompliance && (
          <ToggleForm.FieldDisplay
            hasError={!opportunityLength}
            label={intl.formatMessage(processMessages.employmentDuration)}
          >
            {localizedString(opportunityLength?.label, { intl })}
          </ToggleForm.FieldDisplay>
        )}
        <ToggleForm.FieldDisplay
          label={intl.formatMessage(processMessages.hiddenProcess)}
        >
          {isHidden
            ? intl.formatMessage({
                defaultMessage: "Hidden",
                id: "PT/mOx",
                description: "Label for when a process is hidden",
              })
            : intl.formatMessage({
                defaultMessage: "Not hidden",
                id: "n27x+U",
                description: "Label for when a process is not hidden",
              })}
        </ToggleForm.FieldDisplay>
      </div>
    </>
  );
};

export default Display;
