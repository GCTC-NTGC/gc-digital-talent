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
  experience: SkillExperiencesCardExperienceFragment;
  skill: SkillExperiencesCardSkill;
  headingAs: HeadingRank;
  readOnly: boolean;
}

const SkillExperienceRow = ({
  experience,
  skill,
  headingAs,
  readOnly,
}: SkillExperienceRowProps) => {
  const intl = useIntl();
  const justification = experience.skills?.find(
    (experienceSkill) => experienceSkill.id === skill.id,
  )?.experienceSkillRecord?.details;

  return (
    <div className="p-6 not-last:border-b not-last:border-b-gray-100 odd:bg-gray-100/30 dark:not-last:border-b-gray-700 dark:odd:bg-gray-700/50 dark:even:bg-gray-700/30">
      <PreviewList.Root>
        <SkillExperiencePreviewItem
          experience={experience}
          skill={skill}
          headingAs={headingAs}
          readOnly={readOnly}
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
      </PreviewList.Root>
    </div>
  );
};

export default SkillExperienceRow;
