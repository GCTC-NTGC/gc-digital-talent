import type { ReactNode } from "react";
import { useIntl } from "react-intl";

import type { SkillExperiencesCardExperienceFragment } from "@gc-digital-talent/graphql";
import { commonMessages } from "@gc-digital-talent/i18n";
import type { HeadingRank } from "@gc-digital-talent/ui";
import {
  Heading,
  PreviewList,
  incrementHeadingRank,
} from "@gc-digital-talent/ui";

import SkillExperiencePreviewItem from "./SkillExperiencePreviewItem";
import type { SkillExperiencesCardSkill } from "./types";

interface SkillExperienceRowProps {
  experiences: SkillExperiencesCardExperienceFragment[];
  skill: SkillExperiencesCardSkill;
  headingAs: HeadingRank;
  readOnly: boolean;
  heading?: ReactNode;
}

const SkillExperienceRow = ({
  experiences,
  skill,
  headingAs,
  readOnly,
  heading,
}: SkillExperienceRowProps) => {
  const intl = useIntl();
  const getJustification = (
    experience: SkillExperiencesCardExperienceFragment,
  ) =>
    experience.skills?.find(
      (experienceSkill) => experienceSkill.id === skill.id,
    )?.experienceSkillRecord?.details;

  return (
    <div className="p-6 not-last:border-b not-last:border-b-gray-100 even:bg-gray-100/30 dark:not-last:border-b-gray-700 dark:odd:bg-gray-700/30 dark:even:bg-gray-700/50">
      {heading && <p className="mb-6 font-bold">{heading}</p>}
      <PreviewList.Root>
        {experiences.map((experience, index) => {
          const justification = getJustification(experience);
          return (
            <SkillExperiencePreviewItem
              key={experience.id}
              experience={experience}
              skill={skill}
              headingAs={headingAs}
              readOnly={readOnly}
              index={index}
              listLength={experiences.length}
              details={
                justification && (
                  <>
                    <Heading
                      rank={incrementHeadingRank(headingAs)}
                      className="mt-0 mb-1.5 text-base font-bold lg:text-base"
                    >
                      {intl.formatMessage(
                        {
                          defaultMessage:
                            'How you applied "{skillName}" in this experience',
                          id: "J8Nltm",
                          description:
                            "Heading for a single skill on an experience.",
                        },
                        {
                          skillName:
                            skill.name?.localized ??
                            intl.formatMessage(commonMessages.notAvailable),
                        },
                      )}
                    </Heading>
                    <p>{justification}</p>
                  </>
                )
              }
            />
          );
        })}
      </PreviewList.Root>
    </div>
  );
};

export default SkillExperienceRow;
