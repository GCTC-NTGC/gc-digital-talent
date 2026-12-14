import { useIntl } from "react-intl";

import { CSuiteRoleTitle } from "@gc-digital-talent/graphql";
import type { GenericLocalizedEnum } from "@gc-digital-talent/i18n";
import {
  commonMessages,
  getLocale,
  localizeCurrency,
} from "@gc-digital-talent/i18n";
import { Separator } from "@gc-digital-talent/ui";

import { getExperienceFormLabels } from "~/utils/experienceUtils";

import ContentSection from "../ContentSection";
import type { ContentProps } from "../types";

export interface SupervisoryContentExperience {
  supervisoryPosition?: boolean | null;
  supervisedEmployees?: boolean | null;
  supervisedEmployeesNumber?: number | null;
  budgetManagement?: boolean | null;
  annualBudgetAllocation?: number | null;
  seniorManagementStatus?: boolean | null;
  cSuiteRoleTitle?: GenericLocalizedEnum<CSuiteRoleTitle> | null;
  otherCSuiteRoleTitle?: string | null;
}

const SupervisoryContent = ({
  experience: {
    supervisoryPosition,
    supervisedEmployees,
    supervisedEmployeesNumber,
    budgetManagement,
    annualBudgetAllocation,
    seniorManagementStatus,
    cSuiteRoleTitle,
    otherCSuiteRoleTitle,
  },
  headingRank,
}: ContentProps<SupervisoryContentExperience>) => {
  const intl = useIntl();
  const locale = getLocale(intl);
  const experienceFormLabels = getExperienceFormLabels(intl);

  return (
    <>
      <ContentSection
        title={experienceFormLabels.supervisoryPosition}
        headingRank={headingRank}
      >
        {supervisoryPosition
          ? intl.formatMessage({
              defaultMessage:
                "This role was a management or supervisory position.",
              id: "N/1OYS",
              description: "Label displayed for supervisory position",
            })
          : intl.formatMessage({
              defaultMessage:
                "This role was not a management or supervisory position.",
              id: "zpIBVf",
              description: "Label displayed for supervisory position false",
            })}
      </ContentSection>
      {supervisoryPosition && (
        <>
          <Separator space="sm" decorative />
          <ContentSection
            title={experienceFormLabels.supervisedEmployees}
            headingRank={headingRank}
          >
            {supervisedEmployees
              ? intl.formatMessage({
                  defaultMessage: "I supervised employees in this role.",
                  id: "6RGluQ",
                  description: "Label displayed for supervised employees",
                })
              : intl.formatMessage({
                  defaultMessage: "I did not supervise employees in this role.",
                  id: "ay7kkl",
                  description: "Label displayed for supervised employees false",
                })}
          </ContentSection>
          <Separator space="sm" decorative />
          {supervisedEmployees && (
            <>
              <ContentSection
                title={experienceFormLabels.supervisedEmployeesNumber}
                headingRank={headingRank}
              >
                {supervisedEmployeesNumber ??
                  intl.formatMessage(commonMessages.notApplicable)}
              </ContentSection>
              <Separator space="sm" decorative />
            </>
          )}
          <ContentSection
            title={experienceFormLabels.budgetManagement}
            headingRank={headingRank}
          >
            {budgetManagement
              ? intl.formatMessage({
                  defaultMessage:
                    "This role required that I managed a dedicated budget or had delegated signing authority for a budget.",
                  id: "144l3L",
                  description: "Label displayed for budget management",
                })
              : intl.formatMessage({
                  defaultMessage:
                    "This role did not require that I managed a dedicated budget or had delegated signing authority for a budget.",
                  id: "YNP0uJ",
                  description: "Label displayed for budget management false",
                })}
          </ContentSection>
          <Separator space="sm" decorative />
          {budgetManagement && (
            <>
              <ContentSection
                title={experienceFormLabels.annualBudgetAllocation}
                headingRank={headingRank}
              >
                {annualBudgetAllocation
                  ? localizeCurrency(annualBudgetAllocation, locale)
                  : intl.formatMessage(commonMessages.notApplicable)}
              </ContentSection>
              <Separator space="sm" decorative />
            </>
          )}
          <ContentSection
            title={experienceFormLabels.seniorManagementStatus}
            headingRank={headingRank}
          >
            {seniorManagementStatus
              ? intl.formatMessage({
                  defaultMessage:
                    "This was a chief or deputy chief (C-suite) role.",
                  id: "ZOKEiB",
                  description: "Label displayed for senior management",
                })
              : intl.formatMessage({
                  defaultMessage:
                    "This was not a chief or deputy chief (C-suite) role.",
                  id: "fsTqku",
                  description: "Label displayed for senior management false",
                })}
          </ContentSection>
          {seniorManagementStatus && (
            <>
              <Separator space="sm" decorative />
              <ContentSection
                title={experienceFormLabels.cSuiteRoleTitle}
                headingRank={headingRank}
              >
                {cSuiteRoleTitle
                  ? (cSuiteRoleTitle?.label?.localized ??
                    intl.formatMessage(commonMessages.notAvailable))
                  : intl.formatMessage(commonMessages.notApplicable)}
              </ContentSection>
              {cSuiteRoleTitle?.value === CSuiteRoleTitle.Other && (
                <>
                  <Separator space="sm" decorative />
                  <ContentSection
                    title={experienceFormLabels.otherCSuiteRoleTitle}
                    headingRank={headingRank}
                  >
                    {otherCSuiteRoleTitle ??
                      intl.formatMessage(commonMessages.notApplicable)}
                  </ContentSection>
                </>
              )}
            </>
          )}
        </>
      )}
    </>
  );
};

export default SupervisoryContent;
