import NewspaperIcon from "@heroicons/react/24/outline/NewspaperIcon";
import GlobeAmericasIcon from "@heroicons/react/24/solid/GlobeAmericasIcon";
import type { JSX } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { useIntl } from "react-intl";
import { useQuery } from "urql";

import type { CheckboxOption } from "@gc-digital-talent/forms";
import {
  Checklist,
  RadioGroup,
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
import { commonMessages, errorMessages } from "@gc-digital-talent/i18n";
import { Button, Notice, ToggleSection } from "@gc-digital-talent/ui";

import ToggleForm from "~/components/ToggleForm/ToggleForm";
import useToggleSectionInfo from "~/hooks/useToggleSectionInfo";
import type { EditPoolSectionMetadata } from "~/types/pool";

import ActionWrapper from "../ActionWrapper";
import Display from "./Display";
import type { FormValues } from "./utils";
import {
  advertisementScopeLegend,
  applicantScopeLegend,
  dataToFormValues,
  indeterminateAppointmentNote,
  nationalAreaOfSelectionNotice,
  positionDurationLabels,
  positionDurationLegend,
  selectionScopeDescriptions,
  specifiedPeriodStaffingLegend,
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
  }
`);

const AreaOfSelectionOptions_Query = graphql(/* GraphQL */ `
  query AreaOfSelectionOptions {
    selectionScopes: localizedEnumStrings(enumName: "SelectionScope") {
      value
      label {
        localized
      }
    }
    areaOfSelectionScopes: localizedEnumStrings(
      enumName: "AreaOfSelectionScope"
    ) {
      value
      label {
        localized
      }
    }
    specificStaffingTypes: localizedEnumStrings(
      enumName: "SpecificStaffingType"
    ) {
      value
      label {
        localized
      }
    }
  }
`);

const APPLICANT_SCOPE_VALUES: AreaOfSelectionScope[] = [
  AreaOfSelectionScope.National,
  AreaOfSelectionScope.Exception,
];

const POSITION_DURATION_VALUES: PositionDuration[] = [
  PositionDuration.Permanent,
  PositionDuration.Temporary,
];

// Externally advertised the specified period staffing mechanism options
const EXTERNAL_SPECIFIC_STAFFING_VALUES: SpecificStaffingType[] = [
  SpecificStaffingType.TermAppointment,
  SpecificStaffingType.Seasonal,
  SpecificStaffingType.Casual,
  SpecificStaffingType.Student,
];

interface AreaOfSelectionSectionProps {
  poolQuery: FragmentType<typeof EditPoolAreaOfSelection_Fragment>;
  sectionMetadata: EditPoolSectionMetadata;
}

const AreaOfSelectionSection = ({
  poolQuery,
  sectionMetadata,
}: AreaOfSelectionSectionProps): JSX.Element => {
  const intl = useIntl();
  const pool = getFragment(EditPoolAreaOfSelection_Fragment, poolQuery);
  const [{ data }] = useQuery({ query: AreaOfSelectionOptions_Query });
  const isNull = !pool.selectionScope;
  const emptyRequired = !pool.selectionScope;
  const { isEditing, setIsEditing, icon } = useToggleSectionInfo({
    isNull,
    emptyRequired,
    fallbackIcon: NewspaperIcon,
  });

  const methods = useForm<FormValues>({
    defaultValues: dataToFormValues(pool),
  });

  const [
    selectedSelectionScope,
    selectedAreaOfSelectionScope,
    selectedPositionDuration,
  ] = methods.watch([
    "selectionScope",
    "areaOfSelectionScope",
    "positionDuration",
  ]);
  const isExternal = selectedSelectionScope === SelectionScope.External;
  const showNationalAreaNotice =
    isExternal &&
    selectedAreaOfSelectionScope === AreaOfSelectionScope.National;
  const showIndeterminateNote = !!selectedPositionDuration?.includes(
    PositionDuration.Permanent,
  );
  const showSpecifiedPeriodStaffing = !!selectedPositionDuration?.includes(
    PositionDuration.Temporary,
  );

  // disabled unless status is draft
  const formDisabled = pool.status?.value !== PoolStatus.Draft;

  const scopeItems = localizedEnumToOptions(data?.selectionScopes, intl, [
    SelectionScope.External,
    SelectionScope.Internal,
  ]).map((option) => ({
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

  const applicantScopeItems = localizedEnumToOptions(
    data?.areaOfSelectionScopes?.filter((scope) =>
      APPLICANT_SCOPE_VALUES.includes(scope.value as AreaOfSelectionScope),
    ),
    intl,
  );

  const positionDurationItems = POSITION_DURATION_VALUES.map<CheckboxOption>(
    (value) => ({
      value,
      label: intl.formatMessage(positionDurationLabels[value]),
    }),
  );

  const specificStaffingItems = localizedEnumToOptions(
    isExternal
      ? data?.specificStaffingTypes?.filter((type) =>
          EXTERNAL_SPECIFIC_STAFFING_VALUES.includes(
            type.value as SpecificStaffingType,
          ),
        )
      : data?.specificStaffingTypes,
    intl,
  );

  const subtitle = intl.formatMessage({
    defaultMessage: "This sections lets you specify who is eligible to apply.",
    id: "RFqu46",
    description: "Describes the area of selection section of a process",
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
          {isNull ? <ToggleForm.NullDisplay /> : <Display pool={pool} />}
        </ToggleSection.InitialContent>
        <ToggleSection.OpenContent>
          <FormProvider {...methods}>
            <div className="mb-6 grid gap-6">
              <RadioGroup
                id="selectionScope"
                idPrefix="selectionScope"
                name="selectionScope"
                legend={intl.formatMessage(advertisementScopeLegend)}
                disabled={formDisabled}
                rules={{ required: intl.formatMessage(errorMessages.required) }}
                items={scopeItems}
              />
              <RadioGroup
                id="areaOfSelectionScope"
                idPrefix="areaOfSelectionScope"
                name="areaOfSelectionScope"
                legend={intl.formatMessage(applicantScopeLegend)}
                disabled={formDisabled}
                rules={{ required: intl.formatMessage(errorMessages.required) }}
                items={applicantScopeItems}
              />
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
                      {intl.formatMessage(
                        nationalAreaOfSelectionNotice.learnMore,
                      )}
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
                rules={{ required: intl.formatMessage(errorMessages.required) }}
                items={positionDurationItems}
              />
              {showIndeterminateNote && (
                <Notice.Root color="gray">
                  <Notice.Content>
                    {intl.formatMessage(indeterminateAppointmentNote)}
                  </Notice.Content>
                </Notice.Root>
              )}
              {showSpecifiedPeriodStaffing && (
                <Checklist
                  id="specificStaffingType"
                  idPrefix="specificStaffingType"
                  name="specificStaffingType"
                  legend={intl.formatMessage(specifiedPeriodStaffingLegend)}
                  disabled={formDisabled}
                  rules={{
                    required: intl.formatMessage(errorMessages.required),
                  }}
                  items={specificStaffingItems}
                />
              )}
            </div>
            <ActionWrapper>
              <ToggleSection.Close>
                <Button mode="inline" type="button" color="warning">
                  {intl.formatMessage(commonMessages.cancel)}
                </Button>
              </ToggleSection.Close>
            </ActionWrapper>
          </FormProvider>
        </ToggleSection.OpenContent>
      </ToggleSection.Content>
    </ToggleSection.Root>
  );
};

export default AreaOfSelectionSection;
