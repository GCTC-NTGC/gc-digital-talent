import type { IntlShape } from "react-intl";

import type {
  FullCareerExperiencesTalentNominationGroupFragment,
  FullCareerExperiencesUserFragment,
} from "@gc-digital-talent/graphql";
import { sortAlphaBy } from "@gc-digital-talent/helpers";
import { localizedString, commonMessages } from "@gc-digital-talent/i18n";

import experienceMessages from "~/messages/experienceMessages";
import {
  compareByDate,
  formatDurationMonths,
  experiencesDurationMonths,
  isAwardExperience,
  isCommunityExperience,
  isEducationExperience,
  isPersonalExperience,
  isWorkExperience,
} from "~/utils/experienceUtils";

type ExperienceItem = NonNullable<
  NonNullable<FullCareerExperiencesUserFragment["experiences"]>[number]
>;

type WorkStreamItem = NonNullable<
  NonNullable<
    FullCareerExperiencesTalentNominationGroupFragment["talentNominationEvent"]["community"]["workStreams"]
  >[number]
>;

export interface AccordionSection {
  id: string;
  title: string;
  subtitle: string | null;
  experiences: ExperienceItem[];
}

// take a list of experiences and organize them into "by experience type" sections
export function buildExperienceByTypeData(
  experiences: ExperienceItem[],
  intl: IntlShape,
) {
  const sections: AccordionSection[] = [
    {
      id: "WorkExperience",
      title: intl.formatMessage(experienceMessages.work),
      subtitle: null,
      experiences:
        experiences.filter(isWorkExperience).sort(compareByDate) ?? [],
    } as const,
    {
      id: "AwardExperience",
      title: intl.formatMessage(experienceMessages.award),
      subtitle: null,
      experiences:
        experiences
          .filter(isAwardExperience)
          .map((awardExperience) => ({
            ...awardExperience,
            startDate: awardExperience.awardedDate,
            endDate: awardExperience.awardedDate,
          }))
          .sort(compareByDate) ?? [],
    } as const,
    {
      id: "CommunityExperience",
      title: intl.formatMessage(experienceMessages.community),
      subtitle: null,
      experiences:
        experiences.filter(isCommunityExperience).sort(compareByDate) ?? [],
    } as const,
    {
      id: "EducationExperience",
      title: intl.formatMessage(experienceMessages.education),
      subtitle: null,
      experiences:
        experiences.filter(isEducationExperience).sort(compareByDate) ?? [],
    } as const,
    {
      id: "PersonalExperience",
      title: intl.formatMessage(experienceMessages.personal),
      subtitle: null,
      experiences:
        experiences.filter(isPersonalExperience).sort(compareByDate) ?? [],
    } as const,
  ].filter((e) => e.experiences.length > 0);

  return {
    sections,
  };
}

// take a list of experiences and work streams and organize them into "by work stream" sections, and a footer of unused work streams
export function buildExperienceByWorkStreamData(
  experiences: ExperienceItem[],
  workStreams: WorkStreamItem[],
  intl: IntlShape,
) {
  const workExperiences = experiences.filter(isWorkExperience);

  const workStreamsAndTheirExperiences = workStreams.map((workStream) => ({
    workStream: workStream,
    experiences: workExperiences.filter((experience) =>
      experience.workStreams?.some(
        (experienceWorkStream) => experienceWorkStream.id == workStream.id,
      ),
    ),
  }));

  const sections: AccordionSection[] = workStreamsAndTheirExperiences
    .filter((bundle) => bundle.experiences.length)
    .map((bundle) => ({
      id: bundle.workStream.id,
      title: localizedString(bundle.workStream.name?.localized, {
        intl,
        fallback: intl.formatMessage(commonMessages.notProvided),
      }),
      subtitle: formatDurationMonths(
        experiencesDurationMonths(bundle.experiences),
        intl,
      ),
      experiences: bundle.experiences,
    }));

  const workStreamsWithNoExperiences = workStreamsAndTheirExperiences
    .filter((bundle) => !bundle.experiences.length)
    .map((bundle) => bundle.workStream);

  workStreamsWithNoExperiences.sort(
    sortAlphaBy((workStream) => workStream.name?.localized),
  );

  return {
    sections,
    workStreamsWithNoExperiences,
  };
}
