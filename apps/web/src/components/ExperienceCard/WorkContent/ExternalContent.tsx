import { useIntl } from "react-intl";

import type {
  ExternalRoleSeniority,
  ExternalSizeOfOrganization,
} from "@gc-digital-talent/graphql";
import type { GenericLocalizedEnum } from "@gc-digital-talent/i18n";
import { commonMessages } from "@gc-digital-talent/i18n";
import { Separator } from "@gc-digital-talent/ui";

import { getExperienceFormLabels } from "~/utils/experienceUtils";

import ContentSection from "../ContentSection";
import type { ContentProps } from "../types";

export interface ExternalContentExperience {
  division?: string | null;
  extSizeOfOrganization?: GenericLocalizedEnum<ExternalSizeOfOrganization> | null;
  extRoleSeniority?: GenericLocalizedEnum<ExternalRoleSeniority> | null;
}

const ExternalContent = ({
  experience: { division, extSizeOfOrganization, extRoleSeniority },
  headingRank,
}: ContentProps<ExternalContentExperience>) => {
  const intl = useIntl();
  const experienceFormLabels = getExperienceFormLabels(intl);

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
          title={experienceFormLabels.extSizeOfOrganization}
          headingRank={headingRank}
          className="sm:border-r sm:border-gray-200 dark:border-gray-500"
        >
          {extSizeOfOrganization?.label?.localized ??
            intl.formatMessage(commonMessages.notAvailable)}
        </ContentSection>
        <ContentSection
          title={experienceFormLabels.extRoleSeniority}
          headingRank={headingRank}
        >
          {extRoleSeniority?.label?.localized ??
            intl.formatMessage(commonMessages.notAvailable)}
        </ContentSection>
      </div>
    </>
  );
};

export default ExternalContent;
