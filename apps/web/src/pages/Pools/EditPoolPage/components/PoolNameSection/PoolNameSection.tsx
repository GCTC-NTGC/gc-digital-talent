import TagIcon from "@heroicons/react/24/outline/TagIcon";
import type { JSX } from "react";
import { useEffect } from "react";
import { FormProvider, useForm } from "react-hook-form";
import type { MessageDescriptor } from "react-intl";
import { defineMessage, useIntl } from "react-intl";
import { useQuery } from "urql";

import { useFeatureFlags } from "@gc-digital-talent/env";
import type { CheckboxOption } from "@gc-digital-talent/forms";
import {
  Checklist,
  Input,
  RadioGroup,
  Select,
  Submit,
  SwitchInput,
  localizedEnumToOptions,
} from "@gc-digital-talent/forms";
import type { FragmentType } from "@gc-digital-talent/graphql";
import {
  PoolStatus,
  getFragment,
  graphql,
  PoolSelectionLimitation,
  PoolAreaOfSelection,
} from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import {
  localizedString,
  commonMessages,
  ENUM_SORT_ORDER,
  formMessages,
  narrowEnumType,
  sortLocalizedEnumOptions,
  uiMessages,
} from "@gc-digital-talent/i18n";
import { Button, Notice, ToggleSection, Ul } from "@gc-digital-talent/ui";

import ToggleForm from "~/components/ToggleForm/ToggleForm";
import useToggleSectionInfo from "~/hooks/useToggleSectionInfo";
import processMessages from "~/messages/processMessages";
import {
  isInNullState,
  hasEmptyRequiredFields,
  hasEmptyRequiredFieldsDeprecated,
} from "~/validators/process/classification";

import type { SectionProps } from "../../types";
import ActionWrapper from "../ActionWrapper";
import { useEditPoolContext } from "../EditPoolContext";
import CitizensNote from "./CitizensNote";
import Display from "./Display";
import type { FormValues, PoolNameSubmitData } from "./utils";
import { formValuesToSubmitData } from "./utils";

const EditPoolName_Fragment = graphql(/* GraphQL */ `
  fragment EditPoolName on Pool {
    id
    community {
      id
    }
    status {
      value
      label {
        localized
      }
    }
    opportunityLength {
      value
      label {
        localized
      }
    }
    workStream {
      id
      name {
        localized
      }
    }
    classification {
      id
      group
      level
      groupAndLevel
      displayName
    }
    department {
      id
      departmentNumber
      name {
        localized
      }
    }
    name {
      en
      fr
    }
    areaOfSelection {
      value
      label {
        localized
      }
    }
    selectionLimitations {
      value
      label {
        localized
      }
    }
    isHidden
  }
`);

export const PoolClassification_Fragment = graphql(/* GraphQL */ `
  fragment PoolClassification on Classification {
    id
    displayName
  }
`);

const PoolNameOptions_Query = graphql(/* GraphQL */ `
  query PoolNameOptions {
    workStreams {
      id
      name {
        localized
      }
      community {
        id
      }
    }
    opportunityLengths: localizedEnumOptions(
      enumName: "PoolOpportunityLength"
    ) {
      ... on LocalizedPoolOpportunityLength {
        value
        label {
          localized
        }
      }
    }
    allPoolAreaOfSelections: localizedEnumOptions(
      enumName: "PoolAreaOfSelection"
    ) {
      ... on LocalizedPoolAreaOfSelection {
        value
        label {
          localized
        }
      }
    }
  }
`);

export interface SelectionLimitationDefinition {
  value: PoolSelectionLimitation;
  label: MessageDescriptor;
  description: MessageDescriptor | undefined;
}

// defining these here instead of using the LocalizedEnum since we need to select subsets of the entire list and attach descriptions anyway.
const allSelectionLimitations: Record<
  PoolSelectionLimitation,
  SelectionLimitationDefinition
> = {
  AT_LEVEL_ONLY: {
    value: PoolSelectionLimitation.AtLevelOnly,
    label: defineMessage({
      defaultMessage: "At-level only",
      id: "Gnlt31",
      description:
        "Admin interface label for the at-level-only selection limitation",
    }),
    description: defineMessage({
      defaultMessage:
        "This will indicate to applicants that only at-level or equivalent level employees will be considered for this opportunity.",
      id: "p+rROQ",
      description: "Caption for the at-level-only selection limitation",
    }),
  },
  DEPARTMENTAL_PREFERENCE: {
    value: PoolSelectionLimitation.DepartmentalPreference,
    label: defineMessage({
      defaultMessage: "Departmental preference",
      id: "5qjarn",
      description:
        "Admin interface label for the departmental-preference selection limitation",
    }),
    description: defineMessage({
      defaultMessage:
        "This will indicate to applicants that people employed by the departments linked to this opportunity will be given preference during selection.",
      id: "js5ZcB",
      description:
        "Caption for the departmental-preference selection limitation",
    }),
  },
  CANADIAN_CITIZENS: {
    value: PoolSelectionLimitation.CanadianCitizens,
    label: defineMessage({
      defaultMessage: "Only Canadian citizens can apply",
      id: "ee4C6L",
      description:
        "Admin interface label for the canadian-citizen-only selection limitation",
    }),
    description: undefined,
  },
} as const;

interface PoolNameSectionProps extends SectionProps<
  PoolNameSubmitData,
  FragmentType<typeof EditPoolName_Fragment>
> {
  classificationsQuery: FragmentType<typeof PoolClassification_Fragment>[];
}

const PoolNameSection = ({
  poolQuery,
  classificationsQuery,
  sectionMetadata,
  onSave,
}: PoolNameSectionProps): JSX.Element => {
  const intl = useIntl();
  const { jobPosterPolicyCompliance } = useFeatureFlags();
  const pool = getFragment(EditPoolName_Fragment, poolQuery);
  const [{ data }] = useQuery({
    query: PoolNameOptions_Query,
  });
  const isNull = isInNullState(pool);
  const emptyRequired = jobPosterPolicyCompliance
    ? hasEmptyRequiredFields(pool)
    : hasEmptyRequiredFieldsDeprecated(pool);
  const { isSubmitting } = useEditPoolContext();
  const { isEditing, setIsEditing, icon } = useToggleSectionInfo({
    isNull,
    emptyRequired,
    fallbackIcon: TagIcon,
  });
  const classifications = getFragment(
    PoolClassification_Fragment,
    classificationsQuery,
  );

  // if community selected, limited streams, otherwise can pick any
  const workStreams = unpackMaybes(data?.workStreams);
  const workStreamsFiltered = pool?.community?.id
    ? workStreams.filter(
        (stream) => stream.community?.id === pool?.community?.id,
      )
    : workStreams;

  const methods = useForm<FormValues>({
    defaultValues: {
      areaOfSelection: pool.areaOfSelection?.value ?? undefined,
      selectionLimitations: pool.selectionLimitations?.map((l) => l.value),
      classification: pool.classification?.id ?? "",
      department: pool.department?.id ?? "",
      stream: pool.workStream?.id ?? undefined,
      specificTitleEn: pool.name?.en ?? "",
      specificTitleFr: pool.name?.fr ?? "",
      opportunityLength: pool.opportunityLength?.value,
      isHidden: pool.isHidden ?? false,
    },
  });
  const { handleSubmit, watch, resetField } = methods;

  // hooks to watch, needed for conditional rendering
  const [selectedAreaOfSelection, selectionLimitations, isHidden] = watch([
    "areaOfSelection",
    "selectionLimitations",
    "isHidden",
  ]);

  /**
   * Reset un-rendered fields
   */
  useEffect(() => {
    const resetDirtyField = (name: keyof FormValues) => {
      resetField(name, { keepDirty: false, defaultValue: null });
    };

    // Reset all optional fields
    if (selectedAreaOfSelection != pool.areaOfSelection?.value) {
      resetDirtyField("selectionLimitations");
    }
  }, [resetField, selectedAreaOfSelection, pool.areaOfSelection]);

  const handleSave = async (formValues: FormValues) => {
    return onSave(formValuesToSubmitData(formValues))
      .then(() => {
        methods.reset(formValues, {
          keepDirty: false,
        });
        setIsEditing(false);
      })
      .catch(() => methods.reset(formValues));
  };

  // only some limitation selections are possible depending on area of selection
  let possibleEmployeeLimitations: SelectionLimitationDefinition[] = [];
  // label of limitation selection changes based on area of selection
  let selectionLimitationLabelMessage: MessageDescriptor =
    commonMessages.notProvided;

  switch (selectedAreaOfSelection) {
    case PoolAreaOfSelection.Employees:
      possibleEmployeeLimitations = [
        allSelectionLimitations.AT_LEVEL_ONLY,
        allSelectionLimitations.DEPARTMENTAL_PREFERENCE,
      ] as const;
      selectionLimitationLabelMessage =
        processMessages.selectionLimitationsEmployee;
      break;
    case PoolAreaOfSelection.Public:
      possibleEmployeeLimitations = jobPosterPolicyCompliance
        ? []
        : [allSelectionLimitations.CANADIAN_CITIZENS];
      selectionLimitationLabelMessage =
        processMessages.selectionLimitationsPublic;
      break;
  }

  // disabled unless status is draft
  const formDisabled = pool.status?.value !== PoolStatus.Draft;

  const subtitle = intl.formatMessage({
    defaultMessage:
      "This section covers the process's basics, including classification, job title, and closing date.",
    id: "7Yacsa",
    description: "Describes selecting a advertisement details for a process.",
  });

  return (
    <ToggleSection.Root
      id={`${sectionMetadata.id}-form`}
      open={isEditing}
      onOpenChange={setIsEditing}
    >
      <ToggleSection.Header
        icon={icon.icon}
        color={icon.color}
        rank="h3"
        size="h4"
        toggle={
          <ToggleForm.LabelledTrigger
            disabled={formDisabled}
            sectionTitle={sectionMetadata.title}
          />
        }
        className="font-bold"
      >
        {sectionMetadata.title}
      </ToggleSection.Header>
      <p>{subtitle}</p>
      <ToggleSection.Content>
        <ToggleSection.InitialContent>
          {isNull ? (
            <ToggleForm.NullDisplay />
          ) : (
            <Display
              pool={pool}
              possibleEmployeeLimitations={possibleEmployeeLimitations}
            />
          )}
        </ToggleSection.InitialContent>
        <ToggleSection.OpenContent>
          <FormProvider {...methods}>
            <form onSubmit={handleSubmit(handleSave)}>
              <div className="mb-6 grid gap-6 sm:grid-cols-2">
                {!jobPosterPolicyCompliance && (
                  <>
                    <div className="sm:col-span-2">
                      <RadioGroup
                        id="areaOfSelection"
                        idPrefix="areaOfSelection"
                        legend={intl.formatMessage(
                          processMessages.areaOfSelection,
                        )}
                        name="areaOfSelection"
                        disabled={formDisabled}
                        items={localizedEnumToOptions(
                          narrowEnumType(
                            unpackMaybes(data?.allPoolAreaOfSelections),
                            "PoolAreaOfSelection",
                          ),
                          intl,
                          [
                            PoolAreaOfSelection.Public,
                            PoolAreaOfSelection.Employees,
                          ],
                        )}
                      />
                    </div>

                    {selectedAreaOfSelection &&
                    possibleEmployeeLimitations.length > 0 ? (
                      <div className="sm:col-span-2">
                        <Checklist
                          id="selectionLimitations"
                          idPrefix="selectionLimitations"
                          name="selectionLimitations"
                          legend={intl.formatMessage(
                            selectionLimitationLabelMessage,
                          )}
                          items={possibleEmployeeLimitations.map<CheckboxOption>(
                            (l) => ({
                              label: intl.formatMessage(l.label),
                              value: l.value,
                              contentBelow: l.description
                                ? intl.formatMessage(l.description)
                                : undefined,
                            }),
                          )}
                        />
                      </div>
                    ) : null}
                  </>
                )}

                {!jobPosterPolicyCompliance &&
                  selectionLimitations?.includes(
                    PoolSelectionLimitation.CanadianCitizens,
                  ) && <CitizensNote />}

                <Select
                  id="classification"
                  label={intl.formatMessage({
                    defaultMessage: "Classification",
                    id: "w/qZsH",
                    description:
                      "Label displayed on the pool form classification field.",
                  })}
                  name="classification"
                  nullSelection={intl.formatMessage(
                    uiMessages.nullSelectionOption,
                  )}
                  options={unpackMaybes(classifications).map(
                    ({ id, displayName }) => ({
                      value: id,
                      label: displayName,
                    }),
                  )}
                  disabled={formDisabled}
                />
                <Select
                  id="stream"
                  label={intl.formatMessage(processMessages.stream)}
                  name="stream"
                  nullSelection={intl.formatMessage(
                    uiMessages.nullSelectionOption,
                  )}
                  options={workStreamsFiltered.map((workStream) => ({
                    value: workStream.id,
                    label: localizedString(workStream?.name, { intl }),
                  }))}
                  disabled={formDisabled}
                />
                <Input
                  id="specificTitleEn"
                  name="specificTitleEn"
                  type="text"
                  label={intl.formatMessage({
                    defaultMessage: "Job title",
                    id: "HBuWZ0",
                    description: "Title for job title for a position",
                  })}
                  appendLanguageToLabel={"en"}
                  disabled={formDisabled}
                />
                <Input
                  id="specificTitleFr"
                  name="specificTitleFr"
                  type="text"
                  label={intl.formatMessage({
                    defaultMessage: "Job title",
                    id: "HBuWZ0",
                    description: "Title for job title for a position",
                  })}
                  appendLanguageToLabel={"fr"}
                  disabled={formDisabled}
                />
              </div>
              {!jobPosterPolicyCompliance && (
                <div className="mb-6 grid gap-6">
                  <Select
                    id="opportunityLength"
                    name="opportunityLength"
                    label={intl.formatMessage(
                      processMessages.employmentDuration,
                    )}
                    nullSelection={intl.formatMessage(
                      uiMessages.nullSelectionOption,
                    )}
                    options={localizedEnumToOptions(
                      sortLocalizedEnumOptions(
                        ENUM_SORT_ORDER.POOL_OPPORTUNITY_LENGTH,
                        narrowEnumType(
                          unpackMaybes(data?.opportunityLengths),
                          "PoolOpportunityLength",
                        ),
                      ),
                      intl,
                    )}
                    disabled={formDisabled}
                    doNotSort
                  />
                </div>
              )}
              <div className="mb-6 grid gap-6">
                <SwitchInput
                  id="isHidden"
                  name="isHidden"
                  label={intl.formatMessage(processMessages.hiddenProcess)}
                  color="secondary"
                />
                {isHidden && (
                  <Notice.Root>
                    <Notice.Content>
                      {intl.formatMessage({
                        defaultMessage: "When the process is set to hidden",
                        id: "9tR2Dv",
                        description: "Hidden process description",
                      })}
                      {intl.formatMessage(commonMessages.dividingColon)}
                      <Ul>
                        <li>
                          {intl.formatMessage({
                            defaultMessage:
                              "it will not show on the browse jobs page",
                            id: "BSIGCI",
                            description:
                              "Hidden process description list item 1",
                          })}
                        </li>
                        <li>
                          {intl.formatMessage({
                            defaultMessage:
                              "users will not receive notifications when the process is published",
                            id: "/4oe7T",
                            description:
                              "Hidden process description list item 2",
                          })}
                        </li>
                        <li>
                          {intl.formatMessage({
                            defaultMessage:
                              "users must be provided a direct link to the job poster page in order to apply",
                            id: "dI2g+y",
                            description:
                              "Hidden process description list item 3",
                          })}
                        </li>
                        <li>
                          {intl.formatMessage({
                            defaultMessage:
                              "the process and its candidates will not appear in talent requests",
                            id: "ToPnW+",
                            description:
                              "Hidden process description list item 4",
                          })}
                        </li>
                      </Ul>
                    </Notice.Content>
                  </Notice.Root>
                )}
              </div>
              <ActionWrapper>
                {!formDisabled && (
                  <Submit
                    text={intl.formatMessage(formMessages.saveChanges)}
                    aria-label={intl.formatMessage({
                      defaultMessage: "Save advertisement details",
                      id: "sF6S0Z",
                      description:
                        "Text on a button to save advertisement details",
                    })}
                    color="secondary"
                    mode="solid"
                    isSubmitting={isSubmitting}
                  />
                )}
                <ToggleSection.Close>
                  <Button mode="inline" type="button" color="warning">
                    {intl.formatMessage(commonMessages.cancel)}
                  </Button>
                </ToggleSection.Close>
              </ActionWrapper>
            </form>
          </FormProvider>
        </ToggleSection.OpenContent>
      </ToggleSection.Content>
    </ToggleSection.Root>
  );
};

export default PoolNameSection;
export type { PoolNameSubmitData };
