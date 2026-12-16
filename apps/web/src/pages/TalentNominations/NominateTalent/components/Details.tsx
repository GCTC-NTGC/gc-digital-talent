import RectangleGroupIcon from "@heroicons/react/24/outline/RectangleGroupIcon";
import { useCallback, useEffect, useId } from "react";
import { useFormContext } from "react-hook-form";
import { useIntl } from "react-intl";

import { isPastDateTime } from "@gc-digital-talent/date-helpers";
import {
  Checklist,
  Combobox,
  Input,
  localizedEnumToOptions,
  RadioGroup,
  Select,
} from "@gc-digital-talent/forms";
import type {
  FragmentType,
  UpdateTalentNominationInput,
  TalentNominationUserReview,
} from "@gc-digital-talent/graphql";
import {
  getFragment,
  graphql,
  NineBoxRating,
  TalentNominationLateralMovementOption,
  TalentNominationStep,
} from "@gc-digital-talent/graphql";
import { unpackMaybes, workEmailDomainRegex } from "@gc-digital-talent/helpers";
import {
  localizedString,
  commonMessages,
  errorMessages,
  getTalentNominationLateralMovementOption,
  uiMessages,
  narrowEnumType,
} from "@gc-digital-talent/i18n";
import { Heading, Notice } from "@gc-digital-talent/ui";

import ClassificationInput from "~/components/ClassificationInput/ClassificationInput";
import EmployeeSearchInput from "~/components/EmployeeSearchInput/EmployeeSearchInput";
import { fragmentToEmployee } from "~/components/EmployeeSearchInput/utils";
import adminMessages from "~/messages/adminMessages";

import labels from "../labels";
import messages from "../messages";
import type { BaseFormValues } from "../types";
import useCurrentStep from "../useCurrentStep";
import { sortOrder as userReviewOptionsSortOrder } from "../userReview";
import EmployeeSearchWell from "./EmployeeSearchWell";
import NineBoxDescription from "./NineBoxDescription";
import SubHeading from "./SubHeading";
import type { SubmitDataTransformer } from "./UpdateForm";
import UpdateForm from "./UpdateForm";

const DetailsFieldsOptions_Fragment = graphql(/* GraphQL */ `
  fragment DetailsFieldsOptions on Query {
    advancementReferenceReviewOptions: localizedEnumOptions(
      enumName: "TalentNominationUserReview"
    ) {
      ... on LocalizedTalentNominationUserReview {
        value
        label {
          localized
        }
      }
    }
    talentNominationLateralMovementOptions: localizedEnumOptions(
      enumName: "TalentNominationLateralMovementOption"
    ) {
      ... on LocalizedTalentNominationLateralMovementOption {
        value
        label {
          localized
        }
      }
    }
    classifications {
      ...ClassificationInput
      id
      groupAndLevel
    }
    departments {
      id
      name {
        localized
      }
    }
  }
`);

const DetailsEmployee_Fragment = graphql(/* GraphQL */ `
  fragment DetailsEmployee on BasicGovEmployeeProfile {
    ...EmployeeSearchResult
  }
`);

const DetailsCommunityDevelopmentProgram_Fragment = graphql(/* GraphQL */ `
  fragment DetailsCommunityDevelopmentProgram on CommunityDevelopmentProgram {
    id
    pivot {
      descriptionForNominations {
        localized
      }
    }
    classifications {
      groupAndLevel
    }
    developmentProgram {
      id
      name {
        localized
      }
    }
  }
`);

const DetailsTalentNominationEvent_Fragment = graphql(/* GraphQL */ `
  fragment DetailsTalentNominationEvent on TalentNominationEvent {
    id
    includeNineBox
    includeDevelopmentOpportunities
  }
`);

type NominationOption =
  | "advancement"
  | "lateralMovement"
  | "developmentProgram";

interface FormValues extends BaseFormValues {
  nineBoxPerformance?: NineBoxRating;
  nineBoxLeadershipPotential?: NineBoxRating;
  nominationOptions: (NominationOption | null)[];
  advancementReference: string | null;
  advancementReferenceReview?: TalentNominationUserReview;
  advancementReferenceFallbackWorkEmail: string | null;
  advancementReferenceFallbackName: string | null;
  advancementReferenceFallbackClassification: string;
  advancementReferenceFallbackClassificationGroup: string | null;
  advancementReferenceFallbackClassificationLevel: string | null;
  advancementReferenceFallbackDepartment: string;
  advancementClassifications: string[];
  lateralMovementOptions: TalentNominationLateralMovementOption[] | null;
  lateralMovementOptionsOther: string | null;
  communityDevelopmentPrograms: string[];
  developmentProgramOptionsOther: string | null;
}

type DetailsFieldsOptionsFragmentType = FragmentType<
  typeof DetailsFieldsOptions_Fragment
>;

interface DetailsFieldsProps {
  optionsQuery?: DetailsFieldsOptionsFragmentType;
  employeeQuery?: FragmentType<typeof DetailsEmployee_Fragment>;
  communityDevelopmentProgramQuery?: FragmentType<
    typeof DetailsCommunityDevelopmentProgram_Fragment
  >[];
  eventQuery?: FragmentType<typeof DetailsTalentNominationEvent_Fragment>;
}

const DetailsFields = ({
  optionsQuery,
  employeeQuery,
  communityDevelopmentProgramQuery,
  eventQuery,
}: DetailsFieldsProps) => {
  const intl = useIntl();

  const options = getFragment(DetailsFieldsOptions_Fragment, optionsQuery);
  const advancementReferenceData = getFragment(
    DetailsEmployee_Fragment,
    employeeQuery,
  );
  const communityDevelopmentProgramData = getFragment(
    DetailsCommunityDevelopmentProgram_Fragment,
    communityDevelopmentProgramQuery,
  );
  const event = getFragment(DetailsTalentNominationEvent_Fragment, eventQuery);

  const { watch, resetField: baseReset } = useFormContext<FormValues>();
  const [
    nominationOptions,
    advancementReference,
    lateralMovementOptions,
    communityDevelopmentPrograms,
    nineBoxPerformance,
    nineBoxLeadershipPotential,
  ] = watch([
    "nominationOptions",
    "advancementReference",
    "lateralMovementOptions",
    "communityDevelopmentPrograms",
    "nineBoxPerformance",
    "nineBoxLeadershipPotential",
  ]);

  const noOptionsSelected = nominationOptions?.length === 0;

  const advancement = nominationOptions.includes("advancement");
  const advancementReferenceUnset = typeof advancementReference === "undefined";
  const advancementReferenceNotFound = advancementReference === null;

  const lateralMovement = nominationOptions?.includes("lateralMovement");
  const lateralMovementOptionOther = lateralMovementOptions?.includes(
    TalentNominationLateralMovementOption.Other,
  );

  const developmentProgram = nominationOptions.includes("developmentProgram");
  const developmentProgramOptionOther =
    communityDevelopmentPrograms.includes("other");

  const resetField = useCallback(
    (name: keyof FormValues) =>
      baseReset(name, { defaultValue: null, keepDirty: false }),
    [baseReset],
  );

  useEffect(() => {
    if (advancementReference) {
      resetField("advancementReferenceFallbackName");
      resetField("advancementReferenceFallbackWorkEmail");
      resetField("advancementReferenceFallbackDepartment");
      resetField("advancementReferenceFallbackClassification");
      resetField("advancementReferenceFallbackClassificationGroup");
      resetField("advancementReferenceFallbackClassificationLevel");
    } else {
      resetField("advancementReferenceReview");
    }
  }, [advancementReference, resetField]);

  const advancementReferenceDescription = useId();
  const advancementClassificationsDescription = useId();

  return (
    <div className="flex flex-col gap-6">
      {event?.includeNineBox && (
        <>
          <RadioGroup
            idPrefix="nineBoxPerformance"
            id="nineBoxPerformance"
            name="nineBoxPerformance"
            legend={intl.formatMessage(labels.nomineePerformance)}
            rules={{
              required: intl.formatMessage(errorMessages.required),
            }}
            items={[
              {
                value: NineBoxRating.Low,
                label: intl.formatMessage(labels.lowPerformance),
              },
              {
                value: NineBoxRating.Moderate,
                label: intl.formatMessage(labels.moderatePerformance),
              },
              {
                value: NineBoxRating.High,
                label: intl.formatMessage(labels.highPerformance),
              },
            ]}
          />
          <RadioGroup
            idPrefix="nineBoxLeadershipPotential"
            id="nineBoxLeadershipPotential"
            name="nineBoxLeadershipPotential"
            legend={intl.formatMessage(labels.nomineeLeadershipPotential)}
            rules={{
              required: intl.formatMessage(errorMessages.required),
            }}
            items={[
              {
                value: NineBoxRating.Low,
                label: intl.formatMessage(labels.lowPotential),
                contentBelow: intl.formatMessage(labels.lowPotentialDefinition),
              },
              {
                value: NineBoxRating.Moderate,
                label: intl.formatMessage(labels.moderatePotential),
                contentBelow: intl.formatMessage(
                  labels.moderatePotentialDefinition,
                ),
              },
              {
                value: NineBoxRating.High,
                label: intl.formatMessage(labels.highPotential),
                contentBelow: intl.formatMessage(
                  labels.highPotentialDefinition,
                ),
              },
            ]}
          />
          <NineBoxDescription
            performance={nineBoxPerformance}
            leadershipPotential={nineBoxLeadershipPotential}
          />
        </>
      )}
      <Checklist
        idPrefix="nominationOptions"
        name="nominationOptions"
        legend={intl.formatMessage({
          defaultMessage: "Nomination options",
          id: "khfdlt",
          description:
            "Label for the nomination options checklist on the details step",
        })}
        rules={{
          required: intl.formatMessage(errorMessages.required),
        }}
        items={[
          {
            value: "advancement",
            label: intl.formatMessage(labels.advancement),
            contentBelow: intl.formatMessage({
              defaultMessage:
                "The employee consistently and effectively demonstrates expected behaviours related to advanced skill and merit, as well as the potential and desire for a more senior role. Promotion may be the best approach to maximize their contribution to the organization and the public service.",
              id: "QaifFj",
              description:
                "Description for the advancement nomination option on the details step",
            }),
          },
          {
            value: "lateralMovement",
            label: intl.formatMessage(labels.lateralMovement),
            contentBelow: intl.formatMessage({
              defaultMessage:
                "The employee demonstrates the expected behaviours related to skill and merit and has maximized professional development in their current position. Lateral opportunities would allow them to gain broader experience, enhance skills, satisfy current aspirations, and maintain engagement. An employee must have valid second language evaluation (SLE) results to be assessed as ready for lateral movement.",
              id: "ogWY8Q",
              description:
                "Description for the lateral movement nomination option on the details step",
            }),
          },
          ...(event?.includeDevelopmentOpportunities
            ? [
                {
                  value: "developmentProgram",
                  label: intl.formatMessage(
                    adminMessages.developmentOpportunities,
                  ),
                  contentBelow: intl.formatMessage({
                    defaultMessage:
                      "The employee would benefit from a development or learning opportunity to help prepare them for their next role.",
                    id: "5MFMo5",
                    description:
                      "Description for the development program nomination option on the details step",
                  }),
                },
              ]
            : []),
        ]}
      />
      {noOptionsSelected ? (
        <Notice.Root className="text-center">
          <Notice.Content>
            <p>
              {intl.formatMessage({
                defaultMessage:
                  "Please select one or more nomination options to continue.",
                id: "PwB71+",
                description:
                  "Null message displayed when no nomination options are selected on details step",
              })}
            </p>
          </Notice.Content>
        </Notice.Root>
      ) : (
        <div className="flex flex-col gap-6">
          {advancement && (
            <div className="flex flex-col gap-6">
              <div>
                <Heading rank="h3" size="h6">
                  {intl.formatMessage({
                    defaultMessage: "Advancement options",
                    id: "e0v7Fl",
                    description:
                      "Title for advancement options section in nominations details step",
                  })}
                </Heading>
                <p id={advancementReferenceDescription}>
                  {intl.formatMessage({
                    defaultMessage:
                      "Provide a secondary leader reference who can confirm the candidate's readiness for promotion.",
                    id: "hhvfWc",
                    description:
                      "Description for advancement options section in nominations details step",
                  })}
                </p>
              </div>
              <EmployeeSearchInput
                id="advancementReference"
                name="advancementReference"
                employeeOption={fragmentToEmployee(advancementReferenceData)}
                searchMessageCase="base"
                label={intl.formatMessage({
                  defaultMessage: "Search reference's work email",
                  id: "ZPedK3",
                  description:
                    "Label for search reference input field on a nomination",
                })}
                errorSeverities={{ NO_PROFILE: "warning" }}
                aria-describedby={advancementReferenceDescription}
              />
              {!advancementReferenceUnset && !advancementReferenceNotFound && (
                <>
                  <EmployeeSearchWell />
                  <RadioGroup
                    idPrefix="advancementReferenceReview"
                    id="advancementReferenceReview"
                    name="advancementReferenceReview"
                    legend={intl.formatMessage({
                      defaultMessage:
                        "Review incorrect or out of date information",
                      id: "9rQMYw",
                      description:
                        "Label for review of reference's information",
                    })}
                    rules={{
                      required: intl.formatMessage(errorMessages.required),
                    }}
                    items={localizedEnumToOptions(
                      narrowEnumType(
                        unpackMaybes(
                          options?.advancementReferenceReviewOptions,
                        ),
                        "TalentNominationUserReview",
                      ),
                      intl,
                      userReviewOptionsSortOrder,
                    )}
                  />
                </>
              )}
              {!advancementReferenceUnset && advancementReferenceNotFound && (
                <>
                  <div className="grid gap-6 sm:grid-cols-2">
                    <Input
                      type="text"
                      id="advancementReferenceFallbackName"
                      name="advancementReferenceFallbackName"
                      rules={{
                        required: intl.formatMessage(errorMessages.required),
                      }}
                      label={intl.formatMessage(labels.referencesName)}
                    />
                    <Input
                      type="email"
                      id="advancementReferenceFallbackWorkEmail"
                      name="advancementReferenceFallbackWorkEmail"
                      rules={{
                        required: intl.formatMessage(errorMessages.required),
                        pattern: {
                          value: workEmailDomainRegex,
                          message: intl.formatMessage(
                            errorMessages.notGovernmentEmail,
                          ),
                        },
                      }}
                      label={intl.formatMessage({
                        defaultMessage: "Reference's work email",
                        id: "5fMhLS",
                        description:
                          "Label for the text input for the reference's work email",
                      })}
                    />
                  </div>
                  <div className="grid gap-6 sm:grid-cols-[4fr_1fr]">
                    <ClassificationInput
                      name="advancementReferenceFallbackClassification"
                      classificationsQuery={unpackMaybes(
                        options?.classifications,
                      )}
                      rules={{
                        group: {
                          required: intl.formatMessage(errorMessages.required),
                        },
                        level: {
                          required: intl.formatMessage(errorMessages.required),
                        },
                      }}
                    />
                  </div>
                  <Select
                    id="advancementReferenceFallbackDepartment"
                    name="advancementReferenceFallbackDepartment"
                    rules={{
                      required: intl.formatMessage(errorMessages.required),
                    }}
                    label={intl.formatMessage(labels.referencesDepartment)}
                    nullSelection={intl.formatMessage(
                      uiMessages.nullSelectionOption,
                    )}
                    options={unpackMaybes(options?.departments).map(
                      (department) => ({
                        value: department.id,
                        label: localizedString(department.name.localized, {
                          intl,
                          fallback: "",
                        }),
                      }),
                    )}
                  />
                </>
              )}
              <p id={advancementClassificationsDescription}>
                {intl.formatMessage({
                  defaultMessage:
                    "Based on the nominee’s current substantive classification and performance, please recommend one or more classification options the nominee should be considered for during the referral process.",
                  id: "JwOJSW",
                  description:
                    "Intro for advancement nomination classification selection",
                })}
              </p>
              <Combobox
                id="advancementClassifications"
                name="advancementClassifications"
                isMulti
                label={intl.formatMessage({
                  defaultMessage:
                    "Classification options recommended for this nominee",
                  id: "sDBI5c",
                  description:
                    "Label for advancement eligible classifications field",
                })}
                options={unpackMaybes(options?.classifications).map(
                  ({ id, groupAndLevel }) => ({
                    value: id,
                    label:
                      groupAndLevel ??
                      intl.formatMessage(commonMessages.notProvided),
                  }),
                )}
                aria-describedby={advancementClassificationsDescription}
              />
            </div>
          )}
          {lateralMovement && (
            <div className="flex flex-col gap-6">
              <div>
                <Heading rank="h3" size="h6">
                  {intl.formatMessage(labels.lateralMovementOptions)}
                </Heading>
                <p>
                  {intl.formatMessage({
                    defaultMessage:
                      "Indicate one or more lateral movement options that are recommended for the nominee.",
                    id: "2CzVQo",
                    description:
                      "Description for lateral movement options section in nominations details step",
                  })}
                </p>
              </div>
              <Checklist
                idPrefix="lateralMovementOptions"
                name="lateralMovementOptions"
                legend={intl.formatMessage(labels.lateralMovementOptions)}
                rules={{
                  required: intl.formatMessage(errorMessages.required),
                }}
                items={localizedEnumToOptions(
                  narrowEnumType(
                    unpackMaybes(
                      options?.talentNominationLateralMovementOptions,
                    ),
                    "TalentNominationLateralMovementOption",
                  ),
                  intl,
                  [
                    TalentNominationLateralMovementOption.SmallDepartment,
                    TalentNominationLateralMovementOption.LargeDepartment,
                    TalentNominationLateralMovementOption.CentralDepartment,
                    TalentNominationLateralMovementOption.NewDepartment,
                    TalentNominationLateralMovementOption.ProgramExperience,
                    TalentNominationLateralMovementOption.PolicyExperience,
                    TalentNominationLateralMovementOption.Other,
                  ],
                ).map((item) => {
                  const other: string =
                    TalentNominationLateralMovementOption.Other;
                  if (item.value === other) {
                    return {
                      ...item,
                    };
                  }

                  return {
                    ...item,
                    contentBelow: intl.formatMessage(
                      getTalentNominationLateralMovementOption(item.value),
                    ),
                  };
                })}
              />
              {lateralMovementOptionOther && (
                <Input
                  type="text"
                  id="lateralMovementOptionsOther"
                  name="lateralMovementOptionsOther"
                  label={intl.formatMessage(labels.otherLateralMovement)}
                  rules={{
                    required: intl.formatMessage(errorMessages.required),
                  }}
                />
              )}
            </div>
          )}
          {developmentProgram && (
            <div className="flex flex-col gap-6">
              <div>
                <Heading rank="h3" size="h6">
                  {intl.formatMessage(adminMessages.developmentOpportunities)}
                </Heading>
                <p>
                  {intl.formatMessage({
                    defaultMessage:
                      "Select one or more programs, certifications or accreditations that this nominee would benefit from participating in.",
                    id: "MnwLD0",
                    description:
                      "Description for development program options section in nominations details step",
                  })}
                </p>
              </div>
              <Checklist
                idPrefix="communityDevelopmentPrograms"
                name="communityDevelopmentPrograms"
                legend={intl.formatMessage(
                  adminMessages.developmentOpportunities,
                )}
                rules={{
                  required: intl.formatMessage(errorMessages.required),
                }}
                items={[
                  ...unpackMaybes(communityDevelopmentProgramData).map(
                    (cdp) => ({
                      value: cdp.id,
                      label: localizedString(
                        cdp.developmentProgram.name?.localized,
                        { intl, fallback: "" },
                      ),
                      contentBelow: (
                        <>
                          {cdp.classifications &&
                          cdp?.classifications.length > 0 ? (
                            <>
                              {intl.formatMessage({
                                defaultMessage: "Restricted to",
                                id: "622Kr4",
                                description:
                                  "List of classifications that development programs are limited to",
                              })}
                              {intl.formatMessage(commonMessages.dividingColon)}

                              {cdp.classifications
                                .map(({ groupAndLevel }) => groupAndLevel)
                                .join(", ")}
                              <br />
                            </>
                          ) : null}
                          {cdp.pivot?.descriptionForNominations?.localized}
                        </>
                      ),
                    }),
                  ),
                  {
                    value: "other",
                    label: intl.formatMessage(commonMessages.other),
                  },
                ]}
              />
              {developmentProgramOptionOther && (
                <Input
                  type="text"
                  id="developmentProgramOptionsOther"
                  name="developmentProgramOptionsOther"
                  label={intl.formatMessage(labels.otherDevelopmentProgram)}
                  rules={{
                    required: intl.formatMessage(errorMessages.required),
                  }}
                />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const NominateTalentDetails_Fragment = graphql(/* GraphQL */ `
  fragment NominateTalentDetails on TalentNomination {
    id
    talentNominationEvent {
      id
      ...DetailsTalentNominationEvent
      communityDevelopmentPrograms(trashed: WITH) {
        id
        ...DetailsCommunityDevelopmentProgram
      }
      closeDate
    }
    nineBoxPerformance {
      value
    }
    nineBoxLeadershipPotential {
      value
    }
    nominateForAdvancement
    advancementReference {
      id
      ...DetailsEmployee
    }
    advancementReferenceReview {
      value
    }
    advancementReferenceFallbackWorkEmail
    advancementReferenceFallbackName
    advancementReferenceFallbackClassification {
      id
      group
      level
    }
    advancementReferenceFallbackDepartment {
      id
    }
    advancementClassifications {
      id
    }
    nominateForLateralMovement
    nominateForDevelopmentPrograms
    lateralMovementOptions {
      value
    }
    lateralMovementOptionsOther
    communityDevelopmentPrograms(trashed: WITH) {
      id
      developmentProgram {
        id
        name {
          localized
        }
      }
    }
    developmentProgramOptionsOther
  }
`);

const transformSubmitData: SubmitDataTransformer<FormValues> = (values) => {
  const hasAdvancement = values.nominationOptions.includes("advancement");
  const hasLateralMovement =
    values.nominationOptions.includes("lateralMovement");
  const hasDevelopmentProgram =
    values.nominationOptions.includes("developmentProgram");

  const hasAdvancementReference = !!values.advancementReference;

  let advancementReference: UpdateTalentNominationInput["advancementReference"] =
    hasAdvancementReference ? { connect: values.advancementReference } : null;
  if (values.advancementReferenceFallbackWorkEmail) {
    advancementReference = { disconnect: true };
  }
  return {
    id: values.id,
    nineBoxPerformance: values.nineBoxPerformance ?? null,
    nineBoxLeadershipPotential: values.nineBoxLeadershipPotential ?? null,
    nominateForAdvancement: hasAdvancement ?? null,
    nominateForLateralMovement: hasLateralMovement ?? null,
    nominateForDevelopmentPrograms: hasDevelopmentProgram ?? null,
    advancementReference,
    advancementReferenceReview:
      hasAdvancement && hasAdvancementReference
        ? values.advancementReferenceReview
        : null,
    advancementReferenceFallbackWorkEmail:
      hasAdvancement && !hasAdvancementReference
        ? values.advancementReferenceFallbackWorkEmail
        : null,
    advancementReferenceFallbackName:
      hasAdvancement && !hasAdvancementReference
        ? values.advancementReferenceFallbackName
        : null,
    advancementReferenceFallbackClassification:
      hasAdvancement && !hasAdvancementReference
        ? { connect: values.advancementReferenceFallbackClassification }
        : { disconnect: true },
    advancementReferenceFallbackDepartment:
      hasAdvancement && !hasAdvancementReference
        ? { connect: values.advancementReferenceFallbackDepartment }
        : { disconnect: true },
    advancementClassifications: {
      sync: hasAdvancement ? values.advancementClassifications : [],
    },
    lateralMovementOptions: hasLateralMovement
      ? values.lateralMovementOptions
      : [],
    lateralMovementOptionsOther:
      hasLateralMovement &&
      values.lateralMovementOptions?.includes(
        TalentNominationLateralMovementOption.Other,
      )
        ? values.lateralMovementOptionsOther
        : null,
    communityDevelopmentPrograms: hasDevelopmentProgram
      ? {
          sync: unpackMaybes(
            values.communityDevelopmentPrograms.filter(
              (communityDevelopmentProgram) =>
                communityDevelopmentProgram !== "other",
            ),
          ),
        }
      : { sync: [] },
    developmentProgramOptionsOther:
      hasDevelopmentProgram &&
      values.communityDevelopmentPrograms.includes("other")
        ? values.developmentProgramOptionsOther
        : null,
  };
};

interface DetailsProps {
  detailsQuery: FragmentType<typeof NominateTalentDetails_Fragment>;
  optionsQuery: DetailsFieldsOptionsFragmentType;
}

const Details = ({ detailsQuery, optionsQuery }: DetailsProps) => {
  const intl = useIntl();
  const { current } = useCurrentStep();

  const talentNomination = getFragment(
    NominateTalentDetails_Fragment,
    detailsQuery,
  );
  if (current !== TalentNominationStep.NominationDetails) {
    return null;
  }

  const preSubmitValidation = (values: FormValues) => {
    if (
      values.nominationOptions.includes("advancement") &&
      !values.advancementReference &&
      !values.advancementReferenceFallbackWorkEmail
    ) {
      return intl.formatMessage({
        defaultMessage: "To continue, please let us know who the reference is.",
        id: "dztCCI",
        description:
          "Error message when a reference has not been set for a nomination",
      });
    }

    return null;
  };

  let nominationOptions: (NominationOption | null)[] = [];
  if (talentNomination?.nominateForAdvancement) {
    nominationOptions = [...nominationOptions, "advancement"];
  }
  if (talentNomination?.nominateForLateralMovement) {
    nominationOptions = [...nominationOptions, "lateralMovement"];
  }
  if (talentNomination?.nominateForDevelopmentPrograms) {
    nominationOptions = [...nominationOptions, "developmentProgram"];
  }

  const referenceSet =
    !!talentNomination.advancementReference?.id ||
    !!talentNomination.advancementReferenceFallbackName;

  let defaultReference: string | null | undefined;

  if (referenceSet) {
    defaultReference = talentNomination.advancementReference?.id ?? null;
  }

  const closeDate = talentNomination?.talentNominationEvent?.closeDate;
  const isPastEvent = isPastDateTime(closeDate);

  return (
    <UpdateForm<FormValues>
      submitDataTransformer={transformSubmitData}
      preSubmitValidation={preSubmitValidation}
      defaultValues={{
        id: talentNomination.id,
        nineBoxPerformance: talentNomination?.nineBoxPerformance?.value,
        nineBoxLeadershipPotential:
          talentNomination?.nineBoxLeadershipPotential?.value,
        nominationOptions,
        advancementReference: defaultReference,
        advancementReferenceReview:
          talentNomination?.advancementReferenceReview?.value,
        advancementReferenceFallbackWorkEmail:
          talentNomination?.advancementReferenceFallbackWorkEmail ?? undefined,
        advancementReferenceFallbackName:
          talentNomination?.advancementReferenceFallbackName ?? undefined,
        advancementReferenceFallbackClassification:
          talentNomination?.advancementReferenceFallbackClassification?.id,
        advancementReferenceFallbackClassificationGroup:
          talentNomination?.advancementReferenceFallbackClassification?.group,
        advancementReferenceFallbackClassificationLevel:
          talentNomination?.advancementReferenceFallbackClassification?.level.toString(),
        advancementReferenceFallbackDepartment:
          talentNomination?.advancementReferenceFallbackDepartment?.id,
        advancementClassifications: unpackMaybes(
          talentNomination?.advancementClassifications?.flatMap((c) => c.id),
        ),
        lateralMovementOptions:
          talentNomination?.lateralMovementOptions?.map((x) => x.value) ?? null,
        lateralMovementOptionsOther:
          talentNomination?.lateralMovementOptionsOther ?? "",
        communityDevelopmentPrograms: [
          ...unpackMaybes(
            talentNomination?.communityDevelopmentPrograms?.flatMap(
              (cdp) => cdp.id,
            ),
          ),
          talentNomination?.developmentProgramOptionsOther
            ? "other"
            : undefined,
        ],
        developmentProgramOptionsOther:
          talentNomination?.developmentProgramOptionsOther ?? "",
      }}
      isPastEvent={isPastEvent}
    >
      <SubHeading rank="h2" icon={RectangleGroupIcon}>
        {intl.formatMessage(messages.nominationDetails)}
      </SubHeading>
      <p className="my-6">
        {intl.formatMessage({
          defaultMessage:
            "Now, we'll look at the details of the nomination you'd like to submit.",
          id: "z7m8Nt",
          description: "Subtitle for nomination details step",
        })}
      </p>
      <DetailsFields
        optionsQuery={optionsQuery}
        employeeQuery={talentNomination?.advancementReference ?? undefined}
        communityDevelopmentProgramQuery={unpackMaybes(
          talentNomination?.talentNominationEvent?.communityDevelopmentPrograms,
        )}
        eventQuery={talentNomination?.talentNominationEvent}
      />
    </UpdateForm>
  );
};

export default Details;
