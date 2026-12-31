import BuildingIcon from "@heroicons/react/24/outline/BuildingOffice2Icon";
import NewspaperIcon from "@heroicons/react/24/outline/NewspaperIcon";
import GlobeAmericasIcon from "@heroicons/react/24/solid/GlobeAmericasIcon";
import type { JSX, ReactNode } from "react";
import { useEffect } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { useIntl } from "react-intl";
import { useQuery } from "urql";

import type { CheckboxOption } from "@gc-digital-talent/forms";
import {
  Checklist,
  Field,
  RadioGroup,
  Select,
  Submit,
  RichTextInput,
  localizedEnumToOptions,
} from "@gc-digital-talent/forms";
import type { FragmentType } from "@gc-digital-talent/graphql";
import {
  AreaOfSelectionScope,
  getFragment,
  graphql,
  PoolStatus,
  PositionDuration,
  SelectionScope,
  SpecificStaffingType,
} from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import {
  commonMessages,
  errorMessages,
  formMessages,
  narrowEnumType,
  uiMessages,
} from "@gc-digital-talent/i18n";
import { Button, Link, Notice, ToggleSection } from "@gc-digital-talent/ui";

import ToggleForm from "~/components/ToggleForm/ToggleForm";
import { FRENCH_WORDS_PER_ENGLISH_WORD } from "~/constants/talentSearchConstants";
import useToggleSectionInfo from "~/hooks/useToggleSectionInfo";
import processMessages from "~/messages/processMessages";

import type { SectionProps } from "../../types";
import ActionWrapper from "../ActionWrapper";
import { useEditPoolContext } from "../EditPoolContext";
import Display from "./Display";
import type { AreaOfSelectionSubmitData, FormValues } from "./utils";
import {
  advertisementScopeLegend,
  applicantScopeLegend,
  areaOfSelectionCriteriaLegend,
  areaOfSelectionCriteriaRequiredError,
  areaOfSelectionLearnMore,
  atLevelOpportunityMessages,
  customAreaOfSelectionLabel,
  dataToFormValues,
  departmentalAreaOfSelectionNotice,
  employmentLengthLegend,
  exclusionReasonLabel,
  formValuesToSubmitData,
  indeterminateAppointmentNote,
  nationalAreaOfSelectionNotice,
  positionDurationLabels,
  positionDurationLegend,
  selectionScopeDescriptions,
  slidingAreaMessages,
  specifiedPeriodStaffingLegend,
  specifiedPeriodStaffingRequiredError,
  indeterminateStaffingLegend,
  indeterminateStaffingRequiredError,
} from "./utils";

const EditPoolAreaOfSelection_Fragment = graphql(/* GraphQL */ `
  fragment EditPoolAreaOfSelection on Pool {
    id
    status {
      value
      label {
        en
        fr
      }
    }
    selectionScope {
      value
      label {
        en
        fr
        localized
      }
    }
    areaOfSelectionScope {
      value
      label {
        en
        fr
        localized
      }
    }
    areaOfSelectionExclusionReason {
      value
      label {
        en
        fr
        localized
      }
    }
    areaOfSelectionCriteria {
      value
      label {
        en
        fr
        localized
      }
    }
    includesSlidingArea
    atLevel
    positionDuration {
      value
    }
    specificStaffingType {
      value
      label {
        en
        fr
        localized
      }
    }
    indeterminateType {
      value
      label {
        en
        fr
        localized
      }
    }
    employmentLengthYears
    employmentLengthMonths
    department {
      id
      name {
        localized
      }
    }
    customAreaOfSelection {
      en
      fr
      localized
    }
  }
`);

const AreaOfSelectionOptions_Query = graphql(/* GraphQL */ `
  query AreaOfSelectionOptions {
    selectionScopes: localizedEnumOptions(enumName: "SelectionScope") {
      ... on LocalizedSelectionScope {
        value
        label {
          localized
        }
      }
    }
    areaOfSelectionScopes: localizedEnumOptions(
      enumName: "AreaOfSelectionScope"
    ) {
      ... on LocalizedAreaOfSelectionScope {
        value
        label {
          localized
        }
      }
    }
    areaOfSelectionExclusionReasons: localizedEnumOptions(
      enumName: "AreaOfSelectionExclusionReason"
    ) {
      ... on LocalizedAreaOfSelectionExclusionReason {
        value
        label {
          localized
        }
      }
    }
    areaOfSelectionCriteriaOptions: localizedEnumOptions(
      enumName: "AreaOfSelectionCriteria"
    ) {
      ... on LocalizedAreaOfSelectionCriteria {
        value
        label {
          localized
        }
      }
    }
    specificStaffingTypes: localizedEnumOptions(
      enumName: "SpecificStaffingType"
    ) {
      ... on LocalizedSpecificStaffingType {
        value
        label {
          localized
        }
      }
    }
    indeterminateTypes: localizedEnumOptions(enumName: "IndeterminateType") {
      ... on LocalizedIndeterminateType {
        value
        label {
          localized
        }
      }
    }
  }
`);

const EXTERNAL_APPLICANT_SCOPE_VALUES: AreaOfSelectionScope[] = [
  AreaOfSelectionScope.National,
  AreaOfSelectionScope.Exception,
];

const INTERNAL_APPLICANT_SCOPE_VALUES: AreaOfSelectionScope[] = [
  AreaOfSelectionScope.Department,
  AreaOfSelectionScope.Custom,
];

const POSITION_DURATION_VALUES: PositionDuration[] = [
  PositionDuration.Permanent,
  PositionDuration.Temporary,
];

const EXTERNAL_SPECIFIC_STAFFING_VALUES: SpecificStaffingType[] = [
  SpecificStaffingType.TermAppointment,
  SpecificStaffingType.Seasonal,
  SpecificStaffingType.Casual,
  SpecificStaffingType.Student,
];

const INTERNAL_SPECIFIC_STAFFING_VALUES: SpecificStaffingType[] = [
  SpecificStaffingType.TermAppointment,
  SpecificStaffingType.TermDeployment,
  SpecificStaffingType.Assignment,
  SpecificStaffingType.Secondment,
  SpecificStaffingType.Acting,
];

const EMPLOYMENT_LENGTH_MAX_YEARS = 20;
const EMPLOYMENT_LENGTH_MAX_MONTHS = 12;

const TEXT_AREA_MAX_WORDS_EN = 80;
const TEXT_AREA_MAX_WORDS_FR = Math.round(
  TEXT_AREA_MAX_WORDS_EN * FRENCH_WORDS_PER_ENGLISH_WORD,
);

const AREA_OF_SELECTION_SPOTLIGHT_URL =
  "https://www.canada.ca/en/public-service-commission/services/appointment-framework/guides-tools-appointment-framework/spotlight-on-area-of-selection.html";

const spotlightLink = (chunks: ReactNode) => (
  <Link
    newTab
    external
    href={AREA_OF_SELECTION_SPOTLIGHT_URL}
    color="primary"
    inHeading
  >
    {chunks}
  </Link>
);

type AreaOfSelectionSectionProps = SectionProps<
  AreaOfSelectionSubmitData,
  FragmentType<typeof EditPoolAreaOfSelection_Fragment>
>;

const AreaOfSelectionSection = ({
  poolQuery,
  sectionMetadata,
  onSave,
}: AreaOfSelectionSectionProps): JSX.Element => {
  const intl = useIntl();
  const notProvided = intl.formatMessage(commonMessages.notProvided);
  const pool = getFragment(EditPoolAreaOfSelection_Fragment, poolQuery);
  const [{ data }] = useQuery({ query: AreaOfSelectionOptions_Query });
  const isNull = !pool.selectionScope;
  const emptyRequired = !pool.selectionScope;
  const { isSubmitting } = useEditPoolContext();
  const { isEditing, setIsEditing, icon } = useToggleSectionInfo({
    isNull,
    emptyRequired,
    fallbackIcon: NewspaperIcon,
  });

  const methods = useForm<FormValues>({
    defaultValues: dataToFormValues(pool),
  });

  const handleOpenChange = (newIsEditing: boolean) => {
    if (!newIsEditing) {
      methods.reset(dataToFormValues(pool), { keepDirty: false });
    }
    setIsEditing(newIsEditing);
  };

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

  const [
    selectedSelectionScope,
    selectedAreaOfSelectionScope,
    selectedPositionDuration,
    selectedEmploymentLengthYears,
    selectedEmploymentLengthMonths,
  ] = methods.watch([
    "selectionScope",
    "areaOfSelectionScope",
    "positionDuration",
    "employmentLengthYears",
    "employmentLengthMonths",
  ]);

  const isExternal = selectedSelectionScope === SelectionScope.External;
  const isInternal = selectedSelectionScope === SelectionScope.Internal;

  const { resetField } = methods;
  useEffect(() => {
    const resetDirtyField = (
      name: keyof FormValues,
      defaultValue: null | string | string[],
    ) => {
      resetField(name, { keepDirty: false, defaultValue });
    };

    const applicantScopes = isInternal
      ? INTERNAL_APPLICANT_SCOPE_VALUES
      : EXTERNAL_APPLICANT_SCOPE_VALUES;

    if (
      selectedAreaOfSelectionScope &&
      !applicantScopes.includes(selectedAreaOfSelectionScope)
    ) {
      resetDirtyField("areaOfSelectionScope", null);
    }

    if (selectedAreaOfSelectionScope !== AreaOfSelectionScope.Exception) {
      resetDirtyField("areaOfSelectionExclusionReason", null);
    }

    if (
      selectedAreaOfSelectionScope !== AreaOfSelectionScope.Exception &&
      selectedAreaOfSelectionScope !== AreaOfSelectionScope.Custom
    ) {
      resetDirtyField("areaOfSelectionCriteria", []);
      resetDirtyField("includesSlidingArea", []);
      resetDirtyField("customAreaOfSelectionEn", "");
      resetDirtyField("customAreaOfSelectionFr", "");
    }
  }, [isInternal, resetField, selectedAreaOfSelectionScope]);

  const isPermanent = !!selectedPositionDuration?.includes(
    PositionDuration.Permanent,
  );

  const showNationalAreaNotice =
    isExternal &&
    selectedAreaOfSelectionScope === AreaOfSelectionScope.National;

  const showDepartmentalAreaNotice =
    isInternal &&
    selectedAreaOfSelectionScope === AreaOfSelectionScope.Department;

  const showExclusionReason =
    isExternal &&
    selectedAreaOfSelectionScope === AreaOfSelectionScope.Exception;

  const showAreaOfSelectionCriteria =
    selectedAreaOfSelectionScope === AreaOfSelectionScope.Exception ||
    selectedAreaOfSelectionScope === AreaOfSelectionScope.Custom;

  const showIndeterminateNote = isPermanent && isExternal;

  const showIndeterminateStaffing = isPermanent && isInternal;

  const showSpecifiedPeriodStaffing = !!selectedPositionDuration?.includes(
    PositionDuration.Temporary,
  );

  const formDisabled = pool.status?.value !== PoolStatus.Draft;

  const scopeItems = localizedEnumToOptions(
    narrowEnumType(unpackMaybes(data?.selectionScopes), "SelectionScope"),
    intl,
    [SelectionScope.External, SelectionScope.Internal],
  ).map((option) => ({
    ...option,
    contentBelow:
      option.value in selectionScopeDescriptions
        ? intl.formatMessage(
            selectionScopeDescriptions[
              option.value as keyof typeof selectionScopeDescriptions
            ],
          )
        : undefined,
  }));

  const areaOfSelectionScopes = narrowEnumType(
    unpackMaybes(data?.areaOfSelectionScopes),
    "AreaOfSelectionScope",
  );
  const applicantScopeItems = localizedEnumToOptions(
    isInternal
      ? areaOfSelectionScopes.filter((scope) =>
          INTERNAL_APPLICANT_SCOPE_VALUES.includes(scope.value),
        )
      : areaOfSelectionScopes.filter((scope) =>
          EXTERNAL_APPLICANT_SCOPE_VALUES.includes(scope.value),
        ),
    intl,
  );

  const exclusionReasonItems = localizedEnumToOptions(
    narrowEnumType(
      unpackMaybes(data?.areaOfSelectionExclusionReasons),
      "AreaOfSelectionExclusionReason",
    ),
    intl,
  );

  const areaOfSelectionCriteriaItems = localizedEnumToOptions(
    narrowEnumType(
      unpackMaybes(data?.areaOfSelectionCriteriaOptions),
      "AreaOfSelectionCriteria",
    ),
    intl,
  );

  const positionDurationItems = POSITION_DURATION_VALUES.map<CheckboxOption>(
    (value) => ({
      value,
      label: intl.formatMessage(positionDurationLabels[value]),
    }),
  );

  const specificStaffingTypes = narrowEnumType(
    unpackMaybes(data?.specificStaffingTypes),
    "SpecificStaffingType",
  );
  const specificStaffingItems = localizedEnumToOptions(
    isInternal
      ? specificStaffingTypes.filter((type) =>
          INTERNAL_SPECIFIC_STAFFING_VALUES.includes(type.value),
        )
      : specificStaffingTypes.filter((type) =>
          EXTERNAL_SPECIFIC_STAFFING_VALUES.includes(type.value),
        ),
    intl,
  );

  const indeterminateTypeItems = localizedEnumToOptions(
    narrowEnumType(unpackMaybes(data?.indeterminateTypes), "IndeterminateType"),
    intl,
  );

  const yearOptions = Array.from(
    { length: EMPLOYMENT_LENGTH_MAX_YEARS + 1 },
    (_, value) => ({
      value: String(value),
      label: intl.formatNumber(value),
    }),
  );

  const monthOptions = Array.from(
    { length: EMPLOYMENT_LENGTH_MAX_MONTHS + 1 },
    (_, value) => ({
      value: String(value),
      label: intl.formatNumber(value),
    }),
  );

  const validateEmploymentLength = (): string | true =>
    Number(selectedEmploymentLengthYears) === 0 &&
    Number(selectedEmploymentLengthMonths) === 0
      ? intl.formatMessage(processMessages.minimumError)
      : true;

  const atLevelOpportunityItems: CheckboxOption[] = [
    {
      value: "atLevelOpportunity",
      label: intl.formatMessage(atLevelOpportunityMessages.option),
    },
  ];

  const slidingAreaItems: CheckboxOption[] = [
    {
      value: "includesSlidingArea",
      label: intl.formatMessage(slidingAreaMessages.option),
    },
  ];

  const subtitle = intl.formatMessage({
    defaultMessage: "This section lets you specify who is eligible to apply.",
    id: "4ZajMI",
    description: "Describes the area of selection section of a process",
  });

  return (
    <ToggleSection.Root
      id={`${sectionMetadata.id}-form`}
      open={isEditing}
      onOpenChange={handleOpenChange}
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
          {isNull ? <ToggleForm.NullDisplay /> : <Display pool={pool} />}
        </ToggleSection.InitialContent>
        <ToggleSection.OpenContent>
          <FormProvider {...methods}>
            <form onSubmit={methods.handleSubmit(handleSave)}>
              <div className="mb-6 grid gap-6">
                <RadioGroup
                  id="selectionScope"
                  idPrefix="selectionScope"
                  name="selectionScope"
                  legend={intl.formatMessage(advertisementScopeLegend)}
                  disabled={formDisabled}
                  rules={{
                    required: intl.formatMessage(errorMessages.required),
                  }}
                  items={scopeItems}
                />
                <RadioGroup
                  id="areaOfSelectionScope"
                  idPrefix="areaOfSelectionScope"
                  name="areaOfSelectionScope"
                  legend={intl.formatMessage(applicantScopeLegend)}
                  disabled={formDisabled}
                  rules={{
                    required: intl.formatMessage(errorMessages.required),
                  }}
                  items={applicantScopeItems}
                />
                {showExclusionReason && (
                  <Select
                    id="areaOfSelectionExclusionReason"
                    name="areaOfSelectionExclusionReason"
                    label={intl.formatMessage(exclusionReasonLabel)}
                    nullSelection={intl.formatMessage(
                      uiMessages.nullSelectionOption,
                    )}
                    options={exclusionReasonItems}
                    disabled={formDisabled}
                    rules={{
                      required: intl.formatMessage(errorMessages.required),
                    }}
                  />
                )}
                {showAreaOfSelectionCriteria && (
                  <>
                    <p>
                      {intl.formatMessage(
                        {
                          defaultMessage:
                            "For more information on determining area of selection, visit <link>Spotlight on area of selection</link>.",
                          id: "A582A2",
                          description:
                            "Text that provides more information on determining area of selection",
                        },
                        {
                          link: (chunks: ReactNode) => spotlightLink(chunks),
                        },
                      )}
                    </p>
                    <p>
                      {intl.formatMessage({
                        defaultMessage:
                          "Select which criteria are used to establish your area of selection",
                        id: "GW2lt4",
                        description:
                          "Text that provides more information on determining area of selection",
                      })}
                      {intl.formatMessage(commonMessages.dividingColon)}
                    </p>
                    <Checklist
                      id="areaOfSelectionCriteria"
                      idPrefix="areaOfSelectionCriteria"
                      name="areaOfSelectionCriteria"
                      legend={intl.formatMessage(areaOfSelectionCriteriaLegend)}
                      disabled={formDisabled}
                      rules={{
                        required: intl.formatMessage(
                          areaOfSelectionCriteriaRequiredError,
                        ),
                      }}
                      items={areaOfSelectionCriteriaItems}
                    />
                    <p>
                      {intl.formatMessage({
                        defaultMessage:
                          "Will this include a sliding area of selection?",
                        id: "zDqywd",
                        description:
                          "Text that provides more information on determining area of selection",
                      })}
                    </p>
                    <Checklist
                      id="includesSlidingArea"
                      idPrefix="includesSlidingArea"
                      name="includesSlidingArea"
                      legend={intl.formatMessage(slidingAreaMessages.legend)}
                      disabled={formDisabled}
                      items={slidingAreaItems}
                    />
                    <p>
                      {intl.formatMessage({
                        defaultMessage:
                          "Use this field to write the text that will appear on the job advertisement.",
                        id: "Kuwb+U",
                        description:
                          "Text that provides more information on determining area of selection",
                      })}
                    </p>
                    <div className="mb-6 grid gap-6 sm:grid-cols-2">
                      <RichTextInput
                        id="customAreaOfSelectionEn"
                        label={intl.formatMessage(customAreaOfSelectionLabel)}
                        appendLanguageToLabel={"en"}
                        name="customAreaOfSelectionEn"
                        wordLimit={TEXT_AREA_MAX_WORDS_EN}
                        readOnly={formDisabled}
                        rules={{
                          required: intl.formatMessage(errorMessages.required),
                        }}
                      />
                      <RichTextInput
                        id="customAreaOfSelectionFr"
                        label={intl.formatMessage(customAreaOfSelectionLabel)}
                        appendLanguageToLabel={"fr"}
                        name="customAreaOfSelectionFr"
                        wordLimit={TEXT_AREA_MAX_WORDS_FR}
                        readOnly={formDisabled}
                        rules={{
                          required: intl.formatMessage(errorMessages.required),
                        }}
                      />
                    </div>
                  </>
                )}
                {showNationalAreaNotice && (
                  <Notice.Root color="gray">
                    <Notice.Title icon={GlobeAmericasIcon} as="h4">
                      {intl.formatMessage(nationalAreaOfSelectionNotice.title)}
                    </Notice.Title>
                    <Notice.Content>
                      <p>
                        {intl.formatMessage(nationalAreaOfSelectionNotice.body)}
                      </p>
                    </Notice.Content>
                    <Notice.Footer>
                      <p>
                        {intl.formatMessage(areaOfSelectionLearnMore, {
                          link: (chunks: ReactNode) => spotlightLink(chunks),
                        })}
                      </p>
                    </Notice.Footer>
                  </Notice.Root>
                )}
                {showDepartmentalAreaNotice && (
                  <Notice.Root color="gray">
                    <Notice.Title icon={BuildingIcon} as="h4">
                      {intl.formatMessage(
                        departmentalAreaOfSelectionNotice.title,
                      )}
                    </Notice.Title>
                    <Notice.Content>
                      <p>
                        {intl.formatMessage(
                          departmentalAreaOfSelectionNotice.body,
                          {
                            department:
                              pool.department?.name?.localized ?? notProvided,
                            area:
                              pool.customAreaOfSelection?.localized ??
                              notProvided,
                          },
                        )}
                      </p>
                    </Notice.Content>
                    <Notice.Footer>
                      <p>
                        {intl.formatMessage(areaOfSelectionLearnMore, {
                          link: (chunks: ReactNode) => spotlightLink(chunks),
                        })}
                      </p>
                    </Notice.Footer>
                  </Notice.Root>
                )}
                <Checklist
                  id="positionDuration"
                  idPrefix="positionDuration"
                  name="positionDuration"
                  legend={intl.formatMessage(positionDurationLegend)}
                  disabled={formDisabled}
                  rules={{
                    required: intl.formatMessage(errorMessages.required),
                  }}
                  items={positionDurationItems}
                />
                {showIndeterminateNote && (
                  <Notice.Root color="gray">
                    <Notice.Content>
                      {intl.formatMessage(indeterminateAppointmentNote)}
                    </Notice.Content>
                  </Notice.Root>
                )}
                {showIndeterminateStaffing && (
                  <Checklist
                    id="indeterminateType"
                    idPrefix="indeterminateType"
                    name="indeterminateType"
                    legend={intl.formatMessage(indeterminateStaffingLegend)}
                    disabled={formDisabled}
                    rules={{
                      required: intl.formatMessage(
                        indeterminateStaffingRequiredError,
                      ),
                    }}
                    items={indeterminateTypeItems}
                  />
                )}
                {showSpecifiedPeriodStaffing && (
                  <Checklist
                    id="specificStaffingType"
                    idPrefix="specificStaffingType"
                    name="specificStaffingType"
                    legend={intl.formatMessage(specifiedPeriodStaffingLegend)}
                    disabled={formDisabled}
                    rules={{
                      required: intl.formatMessage(
                        specifiedPeriodStaffingRequiredError,
                      ),
                    }}
                    items={specificStaffingItems}
                  />
                )}
                {showSpecifiedPeriodStaffing && (
                  <Field.Fieldset id="employmentLength">
                    <Field.Legend>
                      {intl.formatMessage(employmentLengthLegend)}
                    </Field.Legend>
                    <div className="mt-4 grid gap-6 sm:grid-cols-2">
                      <Select
                        id="employmentLengthYears"
                        name="employmentLengthYears"
                        label={intl.formatMessage(processMessages.yearsLabel)}
                        nullSelection={intl.formatMessage(
                          uiMessages.nullSelectionOption,
                        )}
                        options={yearOptions}
                        disabled={formDisabled}
                        rules={{
                          required: intl.formatMessage(errorMessages.required),
                        }}
                        doNotSort
                        className="w-full"
                      />
                      <Select
                        id="employmentLengthMonths"
                        name="employmentLengthMonths"
                        label={intl.formatMessage(processMessages.monthsLabel)}
                        nullSelection={intl.formatMessage(
                          uiMessages.nullSelectionOption,
                        )}
                        options={monthOptions}
                        disabled={formDisabled}
                        rules={{
                          required: intl.formatMessage(errorMessages.required),
                          validate: validateEmploymentLength,
                        }}
                        doNotSort
                        className="w-full"
                      />
                    </div>
                  </Field.Fieldset>
                )}
                {isInternal && (
                  <Checklist
                    id="atLevelOpportunity"
                    idPrefix="atLevelOpportunity"
                    name="atLevelOpportunity"
                    legend={intl.formatMessage(
                      atLevelOpportunityMessages.legend,
                    )}
                    disabled={formDisabled}
                    items={atLevelOpportunityItems}
                  />
                )}
              </div>
              <ActionWrapper>
                {!formDisabled && (
                  <Submit
                    text={intl.formatMessage(formMessages.saveChanges)}
                    aria-label={intl.formatMessage({
                      defaultMessage: "Save area of selection",
                      id: "DXFGUv",
                      description:
                        "Text on a button to save the area of selection section of a process",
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

export default AreaOfSelectionSection;
