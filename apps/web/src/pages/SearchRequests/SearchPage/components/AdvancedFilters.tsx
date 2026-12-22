import { useState } from "react";
import { useFormContext } from "react-hook-form";
import type { IntlShape } from "react-intl";
import { useIntl } from "react-intl";
import { useQuery } from "urql";

import {
  Checklist,
  RadioGroup,
  localizedEnumToOptions,
} from "@gc-digital-talent/forms";
import { graphql } from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import {
  getEmploymentDuration,
  EmploymentDuration,
  getOperationalRequirement,
  narrowEnumType,
} from "@gc-digital-talent/i18n";
import { Accordion, Button, Heading } from "@gc-digital-talent/ui";

import talentRequestMessages from "~/messages/talentRequestMessages";
import type { FormValues } from "~/types/talentRequestForm";
import { NullSelection } from "~/types/talentRequestForm";

import FilterBlock from "./FilterBlock";

interface FieldOption {
  value: string;
  label: string;
}

const getFieldLabel = (
  value: string | string[],
  options: FieldOption[],
  intl: IntlShape,
) => {
  let label;
  if (Array.isArray(value)) {
    const labels = options
      .filter((option) => value.includes(option.value))
      .map((option) => option.label);

    label = labels.join(", ");
  } else {
    const fieldOption = options.find((option) => option.value === value);

    label = fieldOption?.label;
  }

  return (
    label ??
    intl.formatMessage({
      defaultMessage: "(None selected)",
      id: "+O6J4u",
      description: "Text shown when the filter was not selected",
    })
  );
};

const accordionIds = {
  educationRequirement: "educationRequirement",
  employmentDuration: "employmentDuration",
  operationalRequirements: "operationalRequirements",
};

const AdvancedFilterOptions_Query = graphql(/* GraphQL */ `
  query AdvancedFilterOptions {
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
  }
`);

const AdvancedFilters = () => {
  const intl = useIntl();
  const [{ data, fetching }] = useQuery({
    query: AdvancedFilterOptions_Query,
  });
  const { watch } = useFormContext<FormValues>();
  const [openFilters, setOpenFilters] = useState<string[]>([]);
  const [educationRequirement, employmentDuration, operationalRequirements] =
    watch([
      "educationRequirement",
      "employmentDuration",
      "operationalRequirements",
    ]);

  const educationRequirementOptions = [
    {
      value: "no_diploma",
      label: intl.formatMessage({
        defaultMessage:
          "Can accept a combination of work experience and education",
        id: "74WtLG",
        description:
          "Radio group option for education requirement filter in search form.",
      }),
    },
    {
      value: "has_diploma",
      label: intl.formatMessage({
        defaultMessage: "Required diploma from post-secondary institution",
        id: "KoPFx4",
        description:
          "Radio group option for education requirement filter in search form.",
      }),
    },
  ];

  const employmentDurationOptions = [
    {
      value: NullSelection,
      label: intl.formatMessage({
        defaultMessage:
          "Any duration (short term, long term or indeterminate) (recommended)",
        id: "+K95cA",
        description: "No preference for employment duration - will accept any",
      }),
    },
    {
      value: EmploymentDuration.Term,
      label: intl.formatMessage(getEmploymentDuration(EmploymentDuration.Term)),
    },
    {
      value: EmploymentDuration.Indeterminate,
      label: intl.formatMessage(
        getEmploymentDuration(EmploymentDuration.Indeterminate),
      ),
    },
  ];

  const requirements = narrowEnumType(
    unpackMaybes(data?.operationalRequirements),
    "OperationalRequirement",
  );
  const operationalRequirementOptions = requirements.map(({ value }) => ({
    value,
    label: intl.formatMessage(getOperationalRequirement(value)),
  }));

  const operationalRequirementOptionsShort = localizedEnumToOptions(
    requirements,
    intl,
  );

  const toggleOpenFilters = () => {
    const newOpenFilters =
      openFilters.length === 0 ? Object.values(accordionIds) : [];
    setOpenFilters(newOpenFilters);
  };

  return (
    <>
      <div className="mt-12 mb-3 flex flex-wrap items-center justify-between gap-x-3">
        <Heading rank="h3" size="h6" className="m-0 font-bold">
          {intl.formatMessage({
            defaultMessage: "Advanced filters",
            id: "eozWFc",
            description: "Title for the additional filters",
          })}
        </Heading>
        <Button
          mode="inline"
          color="primary"
          type="button"
          onClick={toggleOpenFilters}
        >
          {openFilters.length > 0
            ? intl.formatMessage({
                defaultMessage:
                  "Collapse all<hidden> advanced filters</hidden>",
                id: "q5V/+5",
                description: "Button text to hide all advanced filters",
              })
            : intl.formatMessage({
                defaultMessage: "Expand all<hidden> advanced filters</hidden>",
                id: "/voRGj",
                description: "Button text to show all advanced filters",
              })}
        </Button>
      </div>
      <Accordion.Root
        type="multiple"
        size="sm"
        value={openFilters}
        onValueChange={setOpenFilters}
      >
        <Accordion.Item value="educationRequirement">
          <Accordion.Trigger
            as="h4"
            subtitle={getFieldLabel(
              educationRequirement,
              educationRequirementOptions,
              intl,
            )}
          >
            {intl.formatMessage({
              defaultMessage: "Education requirement for the job",
              id: "AyP6Fr",
              description:
                "Heading for education requirement filter of the search form.",
            })}
          </Accordion.Trigger>
          <Accordion.Content>
            <FilterBlock
              id="educationRequirementFilter"
              text={intl.formatMessage({
                defaultMessage:
                  "Most jobs in the Digital community do not require a diploma, change this only if the job requires a diploma.",
                id: "mhtcMd",
                description:
                  "Message describing the education requirement filter of the search form.",
              })}
            >
              <RadioGroup
                idPrefix="education_requirement"
                legend={intl.formatMessage({
                  defaultMessage: "Education requirement",
                  id: "+XzATK",
                  description:
                    "Legend for the Education requirement radio group",
                })}
                name="educationRequirement"
                items={educationRequirementOptions}
                trackUnsaved={false}
              />
            </FilterBlock>
          </Accordion.Content>
        </Accordion.Item>
        <Accordion.Item value="employmentDuration">
          <Accordion.Trigger
            as="h4"
            subtitle={getFieldLabel(
              employmentDuration,
              employmentDurationOptions,
              intl,
            )}
          >
            {intl.formatMessage(talentRequestMessages.employmentDuration)}
          </Accordion.Trigger>
          <Accordion.Content>
            <FilterBlock
              id="employmentDurationFilter"
              text={intl.formatMessage({
                defaultMessage:
                  "The selected duration will be compared to the one chosen by candidates in their application. Change this only if the job offer has a determined duration.",
                id: "zu/X7H",
                description:
                  "Message describing the employment duration filter in the search form.",
              })}
            >
              <RadioGroup
                idPrefix="employmentDuration"
                legend="Duration"
                name="employmentDuration"
                items={employmentDurationOptions}
                trackUnsaved={false}
              />
            </FilterBlock>
          </Accordion.Content>
        </Accordion.Item>
        {!fetching && (
          <Accordion.Item value="operationalRequirements">
            <Accordion.Trigger
              as="h4"
              subtitle={getFieldLabel(
                unpackMaybes(operationalRequirements),
                operationalRequirementOptionsShort,
                intl,
              )}
            >
              {intl.formatMessage({
                defaultMessage:
                  "Conditions of employment or operational requirements",
                id: "H/zqKa",
                description:
                  "Heading for operational requirements section of the search form.",
              })}
            </Accordion.Trigger>
            <Accordion.Content>
              <FilterBlock
                id="operationalRequirementFilter"
                text={intl.formatMessage({
                  defaultMessage:
                    "The selected conditions of employment will be compared to the acceptable job requirements chosen by candidates in their applications.",
                  id: "qFFEST",
                  description:
                    "Message describing the operational requirements filter in the search form.",
                })}
              >
                <Checklist
                  idPrefix="operationalRequirements"
                  legend={intl.formatMessage(
                    talentRequestMessages.conditionsOfEmployment,
                  )}
                  name="operationalRequirements"
                  items={operationalRequirementOptions}
                  trackUnsaved={false}
                />
              </FilterBlock>
            </Accordion.Content>
          </Accordion.Item>
        )}
      </Accordion.Root>
    </>
  );
};

export default AdvancedFilters;
