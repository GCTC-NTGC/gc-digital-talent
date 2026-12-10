import type { ReactNode } from "react";
import { useIntl } from "react-intl";
import { useQuery } from "urql";

import type { CheckboxOption } from "@gc-digital-talent/forms";
import {
  Checklist,
  Field,
  RadioGroup,
  Select,
  localizedEnumToOptions,
} from "@gc-digital-talent/forms";
import type { FragmentType } from "@gc-digital-talent/graphql";
import {
  FlexibleWorkLocation,
  TalentRequestSource,
  WorkRegion,
  graphql,
} from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import {
  commonMessages,
  errorMessages,
  getEmploymentEquityGroup,
  narrowEnumType,
  ENUM_SORT_ORDER,
  sortLocalizedEnumOptions,
} from "@gc-digital-talent/i18n";
import { Link, Ul } from "@gc-digital-talent/ui";

import SkillBrowser from "~/components/SkillBrowser/SkillBrowser";
import type { SkillBrowser_Fragment } from "~/components/SkillBrowser/SkillBrowser";
import useRoutes from "~/hooks/useRoutes";
import adminMessages from "~/messages/adminMessages";
import processMessages from "~/messages/processMessages";
import messages from "~/messages/profileMessages";
import talentRequestMessages from "~/messages/talentRequestMessages";
import type {
  TalentRequestClassification,
  TalentRequestWorkStream,
} from "~/types/talentRequestForm";
import { NullSelection } from "~/types/talentRequestForm";

import { getClassificationAriaLabel } from "../utils";
import AdvancedFilters from "./AdvancedFilters";
import FilterBlock from "./FilterBlock";

const SearchRequestOptions_Query = graphql(/* GraphQL */ `
  query SearchRequestOptions {
    languageAbilities: localizedEnumOptions(enumName: "LanguageAbility") {
      ... on LocalizedLanguageAbility {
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
    talentSources: localizedEnumOptions(enumName: "TalentRequestSource") {
      ... on LocalizedTalentRequestSource {
        value
        label {
          localized
        }
      }
    }
  }
`);

interface FormFieldsProps {
  classifications: TalentRequestClassification[];
  skills: FragmentType<typeof SkillBrowser_Fragment>[];
  workStreams: TalentRequestWorkStream[];
}

const internalLink = (href: string, chunks: ReactNode) => (
  <Link href={href}>{chunks}</Link>
);

const FormFields = ({
  classifications,
  skills,
  workStreams,
}: FormFieldsProps) => {
  const intl = useIntl();
  const paths = useRoutes();
  const [{ data }] = useQuery({
    query: SearchRequestOptions_Query,
  });

  const classificationOptions = classifications.map((classification) => ({
    value: classification.groupAndLevel,
    label: classification.displayName,
    ariaLabel: getClassificationAriaLabel(classification),
  }));

  const workStreamOptions = workStreams.map((workStream) => ({
    value: workStream.id,
    label:
      workStream.name?.localized ??
      intl.formatMessage(commonMessages.notAvailable),
  }));

  const languageAbilityOptions = localizedEnumToOptions(
    narrowEnumType(unpackMaybes(data?.languageAbilities), "LanguageAbility"),
    intl,
  );

  // do not render Telework as a region option
  const sortedWorkRegions = sortLocalizedEnumOptions(
    ENUM_SORT_ORDER.WORK_REGION,
    narrowEnumType(unpackMaybes(data?.workRegions), "WorkRegion"),
  ).filter((region) => region.value !== WorkRegion.Telework);
  const workRegionOptions = localizedEnumToOptions(sortedWorkRegions, intl);

  // ONSITE option not rendered as an option on the search page, it is automatically appended in applicantFilterToQueryArgs()
  const flexibleWorkLocationsSortedFiltered = sortLocalizedEnumOptions(
    ENUM_SORT_ORDER.FLEXIBLE_WORK_LOCATION,
    narrowEnumType(
      unpackMaybes(data?.flexibleWorkLocations),
      "FlexibleWorkLocation",
    ),
  ).filter((loc) => loc.value !== FlexibleWorkLocation.Onsite);
  const flexibleWorkLocationOptions: CheckboxOption[] = localizedEnumToOptions(
    flexibleWorkLocationsSortedFiltered,
    intl,
  ).map((loc) => {
    if (loc.value === (FlexibleWorkLocation.Remote as string)) {
      return {
        value: loc.value,
        label: loc.label,
        contentBelow: intl.formatMessage({
          defaultMessage:
            "Employee works 100% remotely, with no requirements to be on-site.",
          id: "j+GOVX",
          description: "Checklist option explanatory note",
        }),
      };
    }
    if (loc.value === (FlexibleWorkLocation.Hybrid as string)) {
      return {
        value: loc.value,
        label: loc.label,
        contentBelow: intl.formatMessage({
          defaultMessage:
            "Employee works for a minimum of 4 days per week on-site, with the rest being remote.",
          id: "FXmkyF",
          description: "Checklist option explanatory note",
        }),
      };
    }
    return {
      value: loc.value,
      label: loc.label,
    };
  });

  const talentSourceOptionsData = narrowEnumType(
    narrowEnumType(unpackMaybes(data?.talentSources), "TalentRequestSource"),
    "TalentRequestSource",
  );

  const talentSourceOptions: CheckboxOption[] = talentSourceOptionsData
    .filter((source) => source.value !== TalentRequestSource.AtLevel)
    .map((source) => {
      if (source.value === TalentRequestSource.QualifiedInPool) {
        return {
          value: source.value,
          label: intl.formatMessage(adminMessages.poolCandidates),
        };
      }
      return {
        value: source.value,
        label:
          source.label?.localized ??
          intl.formatMessage(commonMessages.notAvailable),
      };
    });

  return (
    <>
      <FilterBlock
        id="talentSourceFilter"
        title={intl.formatMessage(talentRequestMessages.talentSource)}
      >
        <div className="flex flex-col gap-y-6">
          <p className="-mb-3">
            {intl.formatMessage({
              defaultMessage:
                "Use this section to choose where your talent comes from",
              id: "iTmnvH",
              description:
                "Message describing the talent source filter in the search form.",
            })}
            {intl.formatMessage(commonMessages.dividingColon)}
          </p>
          <Ul id="talent-source-description" space="md">
            <li>
              {intl.formatMessage({
                defaultMessage:
                  "<strong>Pool candidates</strong> are people who have successfully qualified in a community or departmental recruitment process.",
                id: "5nFcq3",
                description:
                  "Description for pool candidates talent source filter in search form",
              })}
            </li>
            <li>
              {intl.formatMessage({
                defaultMessage:
                  "<strong>Nominated employees</strong> are GC employees who have been put forward for lateral movement or advancement by their departments as part of a community talent management process.",
                id: "CaGMw5",
                description:
                  "Description for nominated employees talent source filter in search form",
              })}
            </li>
          </Ul>
          <Checklist
            idPrefix="talentSources"
            id="talentSources"
            name="talentSources"
            legend={intl.formatMessage(talentRequestMessages.talentSource)}
            items={talentSourceOptions}
            rules={{
              required: intl.formatMessage(errorMessages.required),
            }}
            aria-describedby="talent-source-description"
          />
        </div>
      </FilterBlock>
      <FilterBlock
        id="classificationsFilter"
        title={intl.formatMessage(talentRequestMessages.classification)}
        text={intl.formatMessage({
          defaultMessage:
            "We use this filter to match candidates who express interest in a classification level or to match certain expected salaries in these classifications.",
          id: "J7um4k",
          description:
            "Message describing the classification filter of the search form.",
        })}
      >
        <div className="flex flex-col gap-y-6">
          <p>
            {intl.formatMessage({
              defaultMessage:
                "What is the intended classification and work stream of this position?",
              id: "VpolrX",
              description:
                "Question above classification and work stream filter",
            })}
          </p>
          <Select
            id="classifications"
            label={intl.formatMessage(talentRequestMessages.classification)}
            name="classification"
            nullSelection={intl.formatMessage({
              defaultMessage: "Select a classification",
              id: "HHEQgM",
              description:
                "Placeholder for classification filter in search form.",
            })}
            options={classificationOptions}
            rules={{
              required: intl.formatMessage(errorMessages.required),
            }}
            trackUnsaved={false}
          />
          <Select
            id="stream"
            label={intl.formatMessage(processMessages.stream)}
            name="stream"
            nullSelection={intl.formatMessage({
              defaultMessage: "Select a work stream",
              id: "Jtc63M",
              description: "Placeholder for work stream filter in search form.",
            })}
            options={workStreamOptions}
            rules={{
              required: intl.formatMessage(errorMessages.required),
            }}
            trackUnsaved={false}
          />
        </div>
      </FilterBlock>
      <FilterBlock
        id="skills"
        title={intl.formatMessage({
          defaultMessage: "Skills selection",
          id: "eFvsOG",
          description: "Title for the skill filters on search page.",
        })}
        text={intl.formatMessage(
          {
            defaultMessage:
              "Help us match you to the best candidates by telling us about the skills you need. You can find the definition for each skill in our <link>skills library</link>.",
            id: "YswsoL",
            description:
              "Describing the purpose of the skill filters on Search page.",
          },
          {
            link: (chunks: ReactNode) => internalLink(paths.skills(), chunks),
          },
        )}
      >
        <SkillBrowser query={skills} name="skills" />
        <Field.Context className="mt-1.5">
          {intl.formatMessage({
            defaultMessage:
              "<strong>Note:</strong> Results will include any candidate that matches <strong>1 or more</strong> of the selected skills",
            id: "kLGIuJ",
            description: "Context for skills selection filter in search form.",
          })}
        </Field.Context>
      </FilterBlock>
      <FilterBlock
        id="workingLanguageFilter"
        title={intl.formatMessage(commonMessages.workingLanguageAbility)}
        text={intl.formatMessage({
          defaultMessage:
            "Select the working language of the position you’re hiring for. We'll compare this to the one chosen by candidates in their applications. Candidates who selected bilingual may not have Government of Canada second language evaluation results.",
          id: "BSfL03",
          description:
            "Message describing the work language ability filter in the search form.",
        })}
      >
        <RadioGroup
          idPrefix="languageAbility"
          legend={intl.formatMessage({
            defaultMessage: "Language",
            id: "k3i6lU",
            description: "Legend for a language input or title",
          })}
          name="languageAbility"
          items={[
            {
              value: NullSelection,
              label: intl.formatMessage({
                defaultMessage: "Any language (English or French)",
                id: "YyHN1i",
                description:
                  "No preference for language ability - will accept English or French",
              }),
            },
            ...languageAbilityOptions,
          ]}
          trackUnsaved={false}
        />
      </FilterBlock>
      <FilterBlock
        id="employmentEquityFilter"
        title={intl.formatMessage(commonMessages.employmentEquity)}
        text={intl.formatMessage({
          defaultMessage:
            "You can request candidates from employment equity groups to address current and future representation gaps in the workforce. Categories reflect employment equity groups defined under and collected following the Public Service Employment Act.",
          id: "bhLaJ0",
          description:
            "Message describing the employment equity filter in the search form.",
        })}
      >
        <Checklist
          idPrefix="employmentEquity"
          legend={intl.formatMessage({
            defaultMessage: "Employment equity groups",
            id: "m3qn9l",
            description: "Legend for the employment equity checklist",
          })}
          name="employmentEquity"
          context={intl.formatMessage({
            defaultMessage:
              "<strong>Note:</strong> Results will include any candidate that matches <strong>1 or more</strong> of the selected employment equity groups",
            id: "FPMibV",
            description: "Context for employment equity filter in search form.",
          })}
          items={[
            {
              value: "isWoman",
              label: intl.formatMessage(getEmploymentEquityGroup("woman")),
            },
            {
              value: "isIndigenous",
              label: intl.formatMessage(getEmploymentEquityGroup("indigenous")),
            },
            {
              value: "isVisibleMinority",
              label: intl.formatMessage(getEmploymentEquityGroup("minority")),
            },
            {
              value: "hasDisability",
              label: intl.formatMessage(getEmploymentEquityGroup("disability")),
            },
          ]}
          trackUnsaved={false}
        />
      </FilterBlock>
      {/* update apps/playwright/tests/search-workflows.spec.ts when changing the below, or else */}
      <FilterBlock
        id="locationPreferencesFilter"
        title={intl.formatMessage({
          defaultMessage: "Work location",
          id: "uP+q43",
          description: "Heading for work location section of the search form.",
        })}
        text={intl.formatMessage({
          defaultMessage:
            "If you have more detailed work location requirements, let us know in the comment section of the submission form. You can select more than one region.",
          id: "20vfz6",
          description:
            "Message describing the work location filter in the search form.",
        })}
      >
        {/* update apps/playwright/tests/search-workflows.spec.ts when changing the above, or else */}
        <Checklist
          idPrefix="locationPreferences"
          id="locationPreferences"
          name="locationPreferences"
          context={intl.formatMessage({
            defaultMessage:
              "<strong>Note:</strong> Results will include any candidate that matches <strong>1 or more</strong> of the selected regions",
            id: "7mb9oA",
            description:
              "Context for the work region/location preferences filter in the search form.",
          })}
          legend={intl.formatMessage({
            defaultMessage: "On-site office",
            id: "59TDoK",
            description:
              "Legend for location preferences filter on search form.",
          })}
          items={workRegionOptions}
          rules={{
            required: intl.formatMessage(errorMessages.required),
          }}
        />
      </FilterBlock>
      <FilterBlock
        id="flexibleWorkLocationOptionsFilter"
        text={intl.formatMessage({
          defaultMessage:
            "Select the flexible work location options available for this position.",
          id: "bMM+wm",
          description:
            "Message describing the flexible work locations filter in the search form.",
        })}
      >
        <Checklist
          idPrefix="flexibleWorkLocations"
          id="flexibleWorkLocations"
          name="flexibleWorkLocations"
          legend={intl.formatMessage(messages.flexibleWorkLocationOptions)}
          items={flexibleWorkLocationOptions}
        />
      </FilterBlock>
      <AdvancedFilters />
    </>
  );
};

export default FormFields;
