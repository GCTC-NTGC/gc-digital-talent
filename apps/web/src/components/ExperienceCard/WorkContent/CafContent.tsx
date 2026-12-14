import { useIntl } from "react-intl";

import type { CafEmploymentType, CafRank } from "@gc-digital-talent/graphql";
import type { GenericLocalizedEnum } from "@gc-digital-talent/i18n";
import { commonMessages } from "@gc-digital-talent/i18n";
import { Separator } from "@gc-digital-talent/ui";

import { getExperienceFormLabels } from "~/utils/experienceUtils";

import ContentSection from "../ContentSection";
import type { ContentProps } from "../types";

export interface CafContentExperience {
  cafEmploymentType?: GenericLocalizedEnum<CafEmploymentType> | null;
  cafRank?: GenericLocalizedEnum<CafRank> | null;
}

const CafContent = ({
  experience: { cafEmploymentType, cafRank },
  headingRank,
}: ContentProps<CafContentExperience>) => {
  const intl = useIntl();
  const experienceFormLabels = getExperienceFormLabels(intl);

  return (
    <>
      <ContentSection
        title={experienceFormLabels.cafEmploymentType}
        headingRank={headingRank}
        className="sm:border-r sm:border-gray-200 dark:border-gray-500"
      >
        {cafEmploymentType?.label?.localized ??
          intl.formatMessage(commonMessages.notAvailable)}
      </ContentSection>
      <Separator space="sm" decorative />
      <ContentSection
        title={experienceFormLabels.cafRank}
        headingRank={headingRank}
        className="sm:border-r sm:border-gray-200 dark:border-gray-500"
      >
        {cafRank?.label?.localized ??
          intl.formatMessage(commonMessages.notAvailable)}
      </ContentSection>
    </>
  );
};

export default CafContent;
