import type { MessageDescriptor } from "react-intl";
import { useIntl } from "react-intl";

import {
  Checklist,
  Combobox,
  enumToOptions,
  HiddenInput,
  RadioGroup,
  Select,
} from "@gc-digital-talent/forms";
import type { FragmentType } from "@gc-digital-talent/graphql";
import {
  getFragment,
  graphql,
  WorkRegion,
  AssessmentStepType,
  ApplicationStatus,
} from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import {
  localizedString,
  commonMessages,
  ENUM_SORT_ORDER,
  EmploymentDuration,
  getEmploymentDuration,
  getEmploymentEquityGroup,
  navigationMessages,
  narrowEnumType,
  sortLocalizedEnumOptions,
} from "@gc-digital-talent/i18n";
import { Heading } from "@gc-digital-talent/ui";

import adminMessages from "~/messages/adminMessages";
import applicationMessages from "~/messages/applicationMessages";

import type { CommonFilterDialogProps } from "../FilterDialog/FilterDialog";
import FilterDialog from "../FilterDialog/FilterDialog";
import PoolFilterInput from "../PoolFilterInput/PoolFilterInput";
import { candidateSuspendedFilterToCustomOptions } from "./helpers";
import tableMessages from "./tableMessages";
import type { FormValues } from "./types";

const PoolCandidateFilterDialog_Query = graphql(/* GraphQL */ `
  fragment PoolCandidateFilterDialog on Query {
    classifications {
      group
      level
      groupAndLevel
    }
    skills {
      id
      name {
        localized
      }
    }
    communities {
      id
      name {
        localized
      }
    }
    departments {
      id
      name {
        localized
      }
    }
    workStreams {
      id
      name {
        localized
      }
    }
    expiryFilters: localizedEnumOptions(enumName: "CandidateExpiryFilter") {
      ... on LocalizedCandidateExpiryFilter {
        value
        label {
          localized
        }
      }
    }
    statuses: localizedEnumOptions(enumName: "ApplicationStatus") {
      ... on LocalizedApplicationStatus {
        value
        label {
          localized
        }
      }
    }
    flexibleWorkLocations: localizedEnumOptions(
      enumName: "FlexibleWorkLocation"
    ) {
      ... on LocalizedFlexibleWorkLocation {
        value
        label {
          localized
        }
      }
    }
    languageAbilities: localizedEnumOptions(enumName: "LanguageAbility") {
      ... on LocalizedLanguageAbility {
        value
        label {
          localized
        }
      }
    }
    operationalRequirements: localizedEnumOptions(
      enumName: "OperationalRequirement"
    ) {
      ... on LocalizedOperationalRequirement {
        value
        label {
          localized
        }
      }
    }
    placements: localizedEnumOptions(enumName: "PlacementType") {
      ... on LocalizedPlacementType {
        value
        label {
          localized
        }
      }
    }
    priorityWeights: localizedEnumOptions(enumName: "PriorityWeight") {
      ... on LocalizedPriorityWeight {
        value
        label {
          localized
        }
      }
    }
    referralFilters: localizedEnumOptions(enumName: "CandidateReferralFilter") {
      ... on LocalizedCandidateReferralFilter {
        value
        label {
          localized
        }
      }
    }
    removalReasons: localizedEnumOptions(enumName: "CandidateRemovalReason") {
      ... on LocalizedCandidateRemovalReason {
        value
        label {
          localized
        }
      }
    }
    screeningStages: localizedEnumOptions(enumName: "ScreeningStage") {
      ... on LocalizedScreeningStage {
        value
        label {
          localized
        }
      }
    }
    suspendedFilters: localizedEnumOptions(
      enumName: "CandidateSuspendedFilter"
    ) {
      ... on LocalizedCandidateSuspendedFilter {
        value
        label {
          localized
        }
      }
    }
    workRegions: localizedEnumOptions(enumName: "WorkRegion") {
      ... on LocalizedWorkRegion {
        value
        label {
          localized
        }
      }
    }
    employeeVerifications: localizedEnumOptions(
      enumName: "EmployeeVerification"
    ) {
      ... on LocalizedEmployeeVerification {
        value
        label {
          localized
        }
      }
    }
  }
`);

export const PoolCandidateFilterDialog_StepFragment = graphql(/* GraphQL */ `
  fragment PoolCandidateFilterDialogStep on AssessmentStep {
    sortOrder
    title {
      localized
    }
    type {
      value
      label {
        localized
      }
    }
  }
`);

export type PoolCandidateFilterDialogProps =
  CommonFilterDialogProps<FormValues> & {
    hidePoolFilter?: boolean;
    query?: FragmentType<typeof PoolCandidateFilterDialog_Query>;
    availableSteps?:
      | FragmentType<typeof PoolCandidateFilterDialog_StepFragment>[]
      | null;
  };

const PoolCandidateFilterDialog = ({
  query,
  onSubmit,
  resetValues,
  initialValues,
  hidePoolFilter,
  availableSteps,
}: PoolCandidateFilterDialogProps) => {
  const intl = useIntl();
  const data = getFragment(PoolCandidateFilterDialog_Query, query);
  const notAvailable = intl.formatMessage(commonMessages.notAvailable);

  const steps = getFragment(
    PoolCandidateFilterDialog_StepFragment,
    availableSteps,
  );

  const assessmentSteps = unpackMaybes(steps)
    .filter(
      (step) =>
        !!step.sortOrder &&
        step.sortOrder > 0 &&
        ![
          AssessmentStepType.ApplicationScreening,
          AssessmentStepType.ScreeningQuestionsAtApplication,
          null,
        ].includes(step.type?.value ?? null),
    )
    .sort((a, b) => (a?.sortOrder ?? 0) - (b?.sortOrder ?? 0));

  const equityOption = (value: string, message: MessageDescriptor) => ({
    value,
    label: intl.formatMessage(message),
  });

  return (
    <FilterDialog<FormValues>
      options={{ defaultValues: initialValues }}
      // Remove hidden pools filters from count
      // Default hard-coded filters: expiryStatus, suspendedStatus and poolId
      {...(hidePoolFilter && {
        modifyFilterCount: -3,
      })}
      {...{ resetValues, onSubmit }}
    >
      {!hidePoolFilter ? (
        <>
          <Heading rank="h3" size="h5" className="mt-0 mb-6 font-bold">
            {intl.formatMessage({
              defaultMessage: "Process filters",
              id: "+dlRCu",
              description:
                "Heading for filters associated with a candidates process",
            })}
          </Heading>
          <div className="mb-6 grid gap-6 xs:grid-cols-2">
            <Select
              id="community"
              name="community"
              enableNull
              label={intl.formatMessage(adminMessages.community)}
              nullSelection={intl.formatMessage(
                commonMessages.selectACommunity,
              )}
              options={unpackMaybes(data?.communities).map(({ id, name }) => ({
                value: id,
                label: localizedString(name?.localized, {
                  intl,
                  fallback: notAvailable,
                }),
              }))}
            />
            <Combobox
              id="classifications"
              name="classifications"
              isMulti
              label={intl.formatMessage(adminMessages.classifications)}
              options={unpackMaybes(data?.classifications).map(
                ({ group, level, groupAndLevel }) => ({
                  value: `${group}-${level}`,
                  label: groupAndLevel,
                }),
              )}
            />
            <Combobox
              id="stream"
              name="stream"
              isMulti
              label={intl.formatMessage(adminMessages.streams)}
              options={unpackMaybes(data?.workStreams).map((workStream) => ({
                value: workStream.id,
                label: localizedString(workStream.name?.localized, {
                  intl,
                  fallback: notAvailable,
                }),
              }))}
            />
            <div className="xs:col-span-2">
              <PoolFilterInput />
            </div>
          </div>
        </>
      ) : (
        <HiddenInput name="pools" />
      )}

      <Heading
        rank="h3"
        size="h5"
        className={`${!hidePoolFilter ? "mt-12" : "mt-0"} mb-6 font-bold`}
      >
        {intl.formatMessage({
          defaultMessage: "Application filters",
          id: "/eEV1T",
          description:
            "Heading for filters associated with an applications status",
        })}
      </Heading>

      <div className="mb-6 grid gap-6 xs:grid-cols-3">
        <Combobox
          id="statuses"
          name="statuses"
          isMulti
          doNotSort
          label={intl.formatMessage(applicationMessages.applicationStatus)}
          options={sortLocalizedEnumOptions(
            ENUM_SORT_ORDER.APPLICATION_STATUS,
            narrowEnumType(unpackMaybes(data?.statuses), "ApplicationStatus"),
          )
            .filter((status) => status.value !== ApplicationStatus.Draft)
            .map((status) => ({
              value: status.value,
              label: localizedString(status.label?.localized, {
                intl,
                fallback: notAvailable,
              }),
            }))}
        />
        <Combobox
          id="screeningStages"
          name="screeningStages"
          isMulti
          label={intl.formatMessage(applicationMessages.screeningStage)}
          options={sortLocalizedEnumOptions(
            ENUM_SORT_ORDER.SCREENING_STAGE,
            narrowEnumType(
              unpackMaybes(data?.screeningStages),
              "ScreeningStage",
            ),
          ).map((screeningStage) => ({
            value: screeningStage.value,
            label: localizedString(screeningStage.label?.localized, {
              intl,
              fallback: notAvailable,
            }),
          }))}
        />
        {assessmentSteps.length > 0 && (
          <Combobox
            id="assessmentSteps"
            name="assessmentSteps"
            isMulti
            label={intl.formatMessage(applicationMessages.assessmentStage)}
            doNotSort
            options={assessmentSteps.map((step) => ({
              value: String(step.sortOrder ?? 0),
              label:
                // NOTE: we do want to pass on empty strings

                // oxlint-disable-next-line typescript/prefer-nullish-coalescing
                (step.title?.localized || step.type?.label.localized) ??
                notAvailable,
            }))}
          />
        )}
        <Combobox
          id="placementTypes"
          name="placementTypes"
          isMulti
          label={intl.formatMessage(commonMessages.jobPlacement)}
          options={narrowEnumType(
            unpackMaybes(data?.placements),
            "PlacementType",
          ).map((placementType) => ({
            value: placementType.value,
            label: localizedString(placementType.label?.localized, {
              intl,
              fallback: notAvailable,
            }),
          }))}
        />
        <Combobox
          id="removalReasons"
          name="removalReasons"
          isMulti
          label={intl.formatMessage({
            defaultMessage: "Reason for removal",
            id: "mPxtB3",
            description: "Label for the reason a candidate was removed",
          })}
          options={narrowEnumType(
            unpackMaybes(data?.removalReasons),
            "CandidateRemovalReason",
          ).map((removalReason) => ({
            value: removalReason.value,
            label: localizedString(removalReason.label?.localized, {
              intl,
              fallback: notAvailable,
            }),
          }))}
        />
        <RadioGroup
          idPrefix="expiryStatus"
          name="expiryStatus"
          legend={intl.formatMessage({
            defaultMessage: "Expiry status",
            description: "Label for the expiry status field",
            id: "HDiUEc",
          })}
          items={narrowEnumType(
            unpackMaybes(data?.expiryFilters),
            "CandidateExpiryFilter",
          ).map((expiryFilter) => ({
            value: expiryFilter.value,
            label: localizedString(expiryFilter.label?.localized, {
              intl,
              fallback: notAvailable,
            }),
          }))}
        />
        <RadioGroup
          idPrefix="suspendedStatus"
          name="suspendedStatus"
          legend={intl.formatMessage(tableMessages.interestJobOffers)}
          items={candidateSuspendedFilterToCustomOptions(
            narrowEnumType(
              unpackMaybes(data?.suspendedFilters),
              "CandidateSuspendedFilter",
            ),
            intl,
          )}
        />
      </div>
      <Combobox
        id="referralStatuses"
        name="referralStatuses"
        isMulti
        doNotSort
        label={intl.formatMessage(commonMessages.referralStatus)}
        options={narrowEnumType(
          unpackMaybes(data?.referralFilters),
          "CandidateReferralFilter",
        ).map((referralFilter) => ({
          value: referralFilter.value,
          label: localizedString(referralFilter.label?.localized, {
            intl,
            fallback: notAvailable,
          }),
        }))}
      />

      <Heading rank="h3" size="h5" className="mt-12 mb-6 font-bold">
        {intl.formatMessage({
          defaultMessage: "Profile filters",
          id: "WqxVxb",
          description:
            "Heading for filters associated with a candidates profile",
        })}
      </Heading>

      <div className="grid gap-6 xs:grid-cols-3">
        <div>
          <Select
            id="languageAbility"
            name="languageAbility"
            enableNull
            nullSelection={intl.formatMessage(commonMessages.anyLanguage)}
            label={intl.formatMessage(commonMessages.workingLanguageAbility)}
            options={narrowEnumType(
              unpackMaybes(data?.languageAbilities),
              "LanguageAbility",
            ).map((languageAbility) => ({
              value: languageAbility.value,
              label: localizedString(languageAbility.label?.localized, {
                intl,
                fallback: notAvailable,
              }),
            }))}
            className="mb-6"
          />
          <Select
            id="employmentDuration"
            name="employmentDuration"
            enableNull
            nullSelection={intl.formatMessage({
              defaultMessage: "Any duration",
              id: "Swq+OD",
              description: "Option label for allowing any employment duration",
            })}
            label={intl.formatMessage({
              defaultMessage: "Duration preferences",
              id: "2ingb6",
              description: "Label for the employment duration field",
            })}
            options={enumToOptions(EmploymentDuration).map(({ value }) => ({
              value,
              label: intl.formatMessage(getEmploymentDuration(value, "short")),
            }))}
          />
        </div>
        <Checklist
          idPrefix="equity"
          name="equity"
          legend={intl.formatMessage(commonMessages.employmentEquity)}
          items={[
            equityOption("isWoman", getEmploymentEquityGroup("woman")),
            equityOption(
              "hasDisability",
              getEmploymentEquityGroup("disability"),
            ),
            equityOption(
              "isIndigenous",
              getEmploymentEquityGroup("indigenous"),
            ),
            equityOption(
              "isVisibleMinority",
              getEmploymentEquityGroup("minority"),
            ),
          ]}
        />
        <Checklist
          idPrefix="priorityWeight"
          name="priorityWeight"
          legend={intl.formatMessage(adminMessages.category)}
          items={sortLocalizedEnumOptions(
            ENUM_SORT_ORDER.PRIORITY_WEIGHT,
            narrowEnumType(
              unpackMaybes(data?.priorityWeights),
              "PriorityWeight",
            ),
          ).map((priorityWeight) => ({
            value: priorityWeight.value,
            label: localizedString(priorityWeight.label?.localized, {
              intl,
              fallback: notAvailable,
            }),
          }))}
        />
        <Checklist
          idPrefix="flexibleWorkLocations"
          name="flexibleWorkLocations"
          legend={intl.formatMessage(navigationMessages.flexibleWorkLocations)}
          items={sortLocalizedEnumOptions(
            ENUM_SORT_ORDER.FLEXIBLE_WORK_LOCATION,
            narrowEnumType(
              unpackMaybes(data?.flexibleWorkLocations),
              "FlexibleWorkLocation",
            ),
          ).map((flexibleWorkLocation) => ({
            value: flexibleWorkLocation.value,
            label: localizedString(flexibleWorkLocation.label?.localized, {
              intl,
              fallback: notAvailable,
            }),
          }))}
        />
        <Checklist
          idPrefix="operationalRequirement"
          name="operationalRequirement"
          legend={intl.formatMessage(navigationMessages.workPreferences)}
          items={narrowEnumType(
            unpackMaybes(data?.operationalRequirements),
            "OperationalRequirement",
          ).map((operationalRequirement) => ({
            value: operationalRequirement.value,
            label: localizedString(operationalRequirement.label?.localized, {
              intl,
              fallback: notAvailable,
            }),
          }))}
        />
        <Checklist
          idPrefix="workRegion"
          name="workRegion"
          legend={intl.formatMessage(navigationMessages.workLocation)}
          items={sortLocalizedEnumOptions(
            ENUM_SORT_ORDER.WORK_REGION,
            narrowEnumType(unpackMaybes(data?.workRegions), "WorkRegion"),
          )
            /* remove 'Telework' enum from checklist of options */
            .filter((workRegion) => workRegion.value !== WorkRegion.Telework)
            .map((workRegion) => ({
              value: workRegion.value,
              label: localizedString(workRegion.label?.localized, {
                intl,
                fallback: notAvailable,
              }),
            }))}
        />
        <div className="flex flex-col gap-6 xs:col-span-3">
          <Checklist
            idPrefix="govEmployee"
            name="govEmployee"
            legend={intl.formatMessage(commonMessages.governmentEmployee)}
            items={narrowEnumType(
              unpackMaybes(data?.employeeVerifications),
              "EmployeeVerification",
            ).map((opt) => ({
              value: opt.value,
              label: localizedString(opt.label?.localized, {
                intl,
                fallback: notAvailable,
              }),
            }))}
          />
          <Combobox
            id="departments"
            name="departments"
            isMulti
            label={intl.formatMessage(tableMessages.employeeDepartment)}
            options={unpackMaybes(data?.departments).map((dept) => ({
              value: dept.id,
              label: localizedString(dept.name?.localized, {
                intl,
                fallback: intl.formatMessage(commonMessages.notFound),
              }),
            }))}
          />
          <Combobox
            id="skills"
            name="skills"
            isMulti
            label={intl.formatMessage(adminMessages.skills)}
            options={unpackMaybes(data?.skills).map(({ id, name }) => ({
              value: id,
              label: localizedString(name.localized, {
                intl,
                fallback: notAvailable,
              }),
            }))}
          />
        </div>
      </div>
    </FilterDialog>
  );
};

export default PoolCandidateFilterDialog;
