import { useIntl } from "react-intl";

import type {
  GovContractorRoleSeniority,
  GovPositionType,
} from "@gc-digital-talent/graphql";
import { GovContractorType, GovEmployeeType } from "@gc-digital-talent/graphql";
import type { GenericLocalizedEnum } from "@gc-digital-talent/i18n";
import { commonMessages } from "@gc-digital-talent/i18n";
import {
  Separator,
  UNICODE_CHAR,
  type HeadingRank,
} from "@gc-digital-talent/ui";

import { getExperienceFormLabels } from "~/utils/experienceUtils";

import ContentSection from "../ContentSection";
import type { ContentProps } from "../types";

interface GovContentClassification {
  group: string;
  level: number;
}

export interface GovContentExperience {
  division?: string | null;
  classification?: GovContentClassification | null;
  govEmploymentType?: GenericLocalizedEnum<GovEmployeeType> | null;
  govPositionType?: GenericLocalizedEnum<GovPositionType> | null;
  govContractorRoleSeniority?: GenericLocalizedEnum<GovContractorRoleSeniority> | null;
  govContractorType?: GenericLocalizedEnum<GovContractorType> | null;
  contractorFirmAgencyName?: string | null;
}

interface ClassificationSectionProps {
  title: string;
  headingRank?: HeadingRank;
  content: string;
}

const ClassificationSection = ({
  title,
  headingRank,
  content,
}: ClassificationSectionProps) => {
  return (
    <ContentSection title={title} headingRank={headingRank}>
      {content}
    </ContentSection>
  );
};

const GovContent = ({
  experience: {
    division,
    govEmploymentType,
    classification,
    govPositionType,
    govContractorRoleSeniority,
    govContractorType,
    contractorFirmAgencyName,
  },
  headingRank,
}: ContentProps<GovContentExperience>) => {
  const intl = useIntl();
  const experienceFormLabels = getExperienceFormLabels(intl);

  const group = classification?.group;
  const level = classification?.level;
  const groupAndLevel =
    group && level
      ? group + "-" + (level < 10 ? "0" : "") + level
      : intl.formatMessage(commonMessages.notAvailable);

  if (govEmploymentType?.value === GovEmployeeType.Student) {
    return (
      <>
        <ContentSection
          title={experienceFormLabels.team}
          headingRank={headingRank}
          className="sm:border-r sm:border-gray-200 dark:border-gray-500"
        >
          {division ?? intl.formatMessage(commonMessages.notAvailable)}
        </ContentSection>
        <Separator space="sm" decorative />
        <ContentSection
          title={experienceFormLabels.govEmploymentType}
          headingRank={headingRank}
          className="sm:border-r sm:border-gray-200 dark:border-gray-500"
        >
          {govEmploymentType.label?.localized ??
            intl.formatMessage(commonMessages.notAvailable)}
        </ContentSection>
      </>
    );
  } else if (govEmploymentType?.value === GovEmployeeType.Casual) {
    return (
      <>
        <ContentSection
          title={experienceFormLabels.team}
          headingRank={headingRank}
          className="sm:border-r sm:border-gray-200 dark:border-gray-500"
        >
          {division ?? intl.formatMessage(commonMessages.notAvailable)}
        </ContentSection>
        <Separator space="sm" decorative />
        <div className="grid gap-6 sm:grid-cols-2">
          <ContentSection
            title={experienceFormLabels.govEmploymentType}
            headingRank={headingRank}
            className="sm:border-r sm:border-gray-200 dark:border-gray-500"
          >
            {govEmploymentType.label?.localized ??
              intl.formatMessage(commonMessages.notAvailable)}
          </ContentSection>
          <ClassificationSection
            title={experienceFormLabels.classification}
            headingRank={headingRank}
            content={groupAndLevel}
          />
        </div>
      </>
    );
  } else if (govEmploymentType?.value === GovEmployeeType.Indeterminate) {
    return (
      <>
        <ContentSection
          title={experienceFormLabels.team}
          headingRank={headingRank}
          className="sm:border-r sm:border-gray-200 dark:border-gray-500"
        >
          {division ?? intl.formatMessage(commonMessages.notAvailable)}
        </ContentSection>
        <Separator space="sm" decorative />
        <div className="grid gap-6 sm:grid-cols-3">
          <ContentSection
            title={experienceFormLabels.govEmploymentType}
            headingRank={headingRank}
            className="sm:border-r sm:border-gray-200 dark:border-gray-500"
          >
            {govEmploymentType.label?.localized ??
              intl.formatMessage(commonMessages.notAvailable)}
          </ContentSection>
          <ContentSection
            title={experienceFormLabels.govPositionType}
            headingRank={headingRank}
            className="sm:border-r sm:border-gray-200 dark:border-gray-500"
          >
            {govPositionType?.label?.localized ??
              intl.formatMessage(commonMessages.notAvailable)}
          </ContentSection>
          <ClassificationSection
            title={experienceFormLabels.classification}
            headingRank={headingRank}
            content={groupAndLevel}
          />
        </div>
      </>
    );
  } else if (govEmploymentType?.value === GovEmployeeType.Term) {
    return (
      <>
        <ContentSection
          title={experienceFormLabels.team}
          headingRank={headingRank}
          className="sm:border-r sm:border-gray-200 dark:border-gray-500"
        >
          {division ?? intl.formatMessage(commonMessages.notAvailable)}
        </ContentSection>
        <Separator space="sm" decorative />
        <div className="grid gap-6 sm:grid-cols-3">
          <ContentSection
            title={experienceFormLabels.govEmploymentType}
            headingRank={headingRank}
            className="sm:border-r sm:border-gray-200 dark:border-gray-500"
          >
            {govEmploymentType.label?.localized ??
              intl.formatMessage(commonMessages.notAvailable)}
          </ContentSection>
          <ClassificationSection
            title={experienceFormLabels.classification}
            headingRank={headingRank}
            content={groupAndLevel}
          />
        </div>
      </>
    );
  } else if (govEmploymentType?.value === GovEmployeeType.Contractor) {
    return (
      <>
        <ContentSection
          title={experienceFormLabels.team}
          headingRank={headingRank}
          className="sm:border-r sm:border-gray-200 dark:border-gray-500"
        >
          {division ?? intl.formatMessage(commonMessages.notAvailable)}
        </ContentSection>
        <Separator space="sm" decorative />
        <div className="grid gap-6 sm:grid-cols-3">
          <ContentSection
            title={experienceFormLabels.govEmploymentType}
            headingRank={headingRank}
            className="sm:border-r sm:border-gray-200 dark:border-gray-500"
          >
            {govEmploymentType.label?.localized ??
              intl.formatMessage(commonMessages.notAvailable)}
          </ContentSection>
          <ContentSection
            title={experienceFormLabels.govContractorRoleSeniority}
            headingRank={headingRank}
            className="sm:border-r sm:border-gray-200 dark:border-gray-500"
          >
            {govContractorRoleSeniority?.label?.localized ??
              intl.formatMessage(commonMessages.notAvailable)}
          </ContentSection>
          <ContentSection
            title={experienceFormLabels.govContractorType}
            headingRank={headingRank}
            className="sm:border-r sm:border-gray-200 dark:border-gray-500"
          >
            {govContractorType?.label?.localized ??
              intl.formatMessage(commonMessages.notAvailable)}
          </ContentSection>
        </div>
        {govContractorType?.value === GovContractorType.FirmOrAgency && (
          <>
            <Separator space="sm" decorative />
            <ContentSection
              title={experienceFormLabels.contractorFirmAgencyName}
              headingRank={headingRank}
              className="sm:border-r sm:border-gray-200 dark:border-gray-500"
            >
              {contractorFirmAgencyName ??
                intl.formatMessage(commonMessages.notAvailable)}
            </ContentSection>
          </>
        )}
      </>
    );
  } else if (govEmploymentType?.value === GovEmployeeType.Interchange) {
    return (
      <>
        <ContentSection
          title={experienceFormLabels.team}
          headingRank={headingRank}
          className="sm:border-r sm:border-gray-200 dark:border-gray-500"
        >
          {division ?? intl.formatMessage(commonMessages.notAvailable)}
        </ContentSection>
        <Separator space="sm" decorative />
        <div className="grid gap-6 sm:grid-cols-2">
          <ContentSection
            title={experienceFormLabels.govEmploymentType}
            headingRank={headingRank}
            className="sm:border-r sm:border-gray-200 dark:border-gray-500"
          >
            {govEmploymentType.label?.localized ??
              intl.formatMessage(commonMessages.notAvailable)}
          </ContentSection>
          <ContentSection
            title={experienceFormLabels.classification}
            headingRank={headingRank}
          >
            {classification ? (
              <>
                {classification.group}
                <span>{UNICODE_CHAR.HYPHEN}</span>
                {classification.level < 10 ? "0" : ""}
                {classification.level}
              </>
            ) : (
              intl.formatMessage(commonMessages.notAvailable)
            )}
          </ContentSection>
        </div>
      </>
    );
  }

  return null;
};

export default GovContent;
