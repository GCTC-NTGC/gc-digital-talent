import NewspaperIcon from "@heroicons/react/24/outline/NewspaperIcon";
import GlobeAmericasIcon from "@heroicons/react/24/solid/GlobeAmericasIcon";
import type { JSX } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { useIntl } from "react-intl";
import { useQuery } from "urql";

import { RadioGroup, localizedEnumToOptions } from "@gc-digital-talent/forms";
import type { FragmentType } from "@gc-digital-talent/graphql";
import {
  AreaOfSelectionScope,
  getFragment,
  graphql,
  PoolStatus,
  SelectionScope,
} from "@gc-digital-talent/graphql";
import { commonMessages } from "@gc-digital-talent/i18n";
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
  nationalAreaOfSelectionNotice,
  selectionScopeDescriptions,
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
  }
`);

const AreaOfSelectionOptions_Query = graphql(/* GraphQL */ `
  query AreaOfSelectionOptions {
    selectionScopes: localizedEnumStrings(enumName: "SelectionScope") {
      value
      label {
        en
        fr
      }
    }
    areaOfSelectionScopes: localizedEnumStrings(
      enumName: "AreaOfSelectionScope"
    ) {
      value
      label {
        en
        fr
        localized
      }
    }
  }
`);

// The applicant scope field only offers these two options from the enum
const APPLICANT_SCOPE_VALUES: AreaOfSelectionScope[] = [
  AreaOfSelectionScope.National,
  AreaOfSelectionScope.Exception,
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

  const [selectedSelectionScope, selectedAreaOfSelectionScope] = methods.watch([
    "selectionScope",
    "areaOfSelectionScope",
  ]);
  const showNationalAreaNotice =
    selectedSelectionScope === SelectionScope.External &&
    selectedAreaOfSelectionScope === AreaOfSelectionScope.National;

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
    data?.areaOfSelectionScopes,
    intl,
    APPLICANT_SCOPE_VALUES,
  ).filter((option) =>
    APPLICANT_SCOPE_VALUES.includes(option.value as AreaOfSelectionScope),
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
                items={scopeItems}
              />
              <RadioGroup
                id="areaOfSelectionScope"
                idPrefix="areaOfSelectionScope"
                name="areaOfSelectionScope"
                legend={intl.formatMessage(applicantScopeLegend)}
                disabled={formDisabled}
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
