import { useIntl } from "react-intl";

import { commonMessages, localizedString } from "@gc-digital-talent/i18n";

import { getExperienceFormLabels } from "~/utils/experienceUtils";

import type { AwardContentExperience } from "../AwardContent";
import ContentSection from "../ContentSection";
import type { ContentProps } from "../types";

const AwardContentV1 = ({
  experience: { awardedTo, issuedBy, awardedScope },
  headingRank,
}: ContentProps<AwardContentExperience>) => {
  const intl = useIntl();
  const experienceFormLabels = getExperienceFormLabels(intl);

  return (
    <div className="grid gap-6 sm:grid-cols-3">
      <ContentSection
        title={experienceFormLabels.awardedTo}
        headingRank={headingRank}
        className="sm:border-r sm:border-gray-200 dark:border-gray-500"
      >
        {localizedString(awardedTo?.label, { intl })}
      </ContentSection>
      <ContentSection
        title={experienceFormLabels.issuedBy}
        headingRank={headingRank}
        className="sm:border-r sm:border-gray-200 dark:border-gray-500"
      >
        {issuedBy ?? intl.formatMessage(commonMessages.notAvailable)}
      </ContentSection>
      <ContentSection
        title={experienceFormLabels.awardedScope}
        headingRank={headingRank}
      >
        {localizedString(awardedScope?.label, { intl })}
      </ContentSection>
    </div>
  );
};

export default AwardContentV1;
