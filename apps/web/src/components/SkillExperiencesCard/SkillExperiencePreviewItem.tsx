import type { ReactNode } from "react";
import { useIntl } from "react-intl";

import type { SkillExperiencesCardExperienceFragment } from "@gc-digital-talent/graphql";
import type { HeadingRank } from "@gc-digital-talent/ui";
import { PreviewList } from "@gc-digital-talent/ui";

import AwardPreviewListItem from "~/components/ExperienceListCard/AwardPreviewListItem";
import CommunityPreviewListItem from "~/components/ExperienceListCard/CommunityPreviewListItem";
import EducationPreviewListItem from "~/components/ExperienceListCard/EducationPreviewListItem";
import PersonalPreviewListItem from "~/components/ExperienceListCard/PersonalPreviewListItem";
import WorkPreviewListItem from "~/components/ExperienceListCard/WorkPreviewListItem";
import ExperienceSkillFormDialog from "~/components/ExperienceSkillFormDialog/ExperienceSkillFormDialog";
import {
  isAwardExperience,
  isCommunityExperience,
  isEducationExperience,
  isPersonalExperience,
} from "~/utils/experienceUtils";

import type { SkillExperiencesCardSkill } from "./types";

interface SkillExperiencePreviewItemProps {
  experience: SkillExperiencesCardExperienceFragment;
  skill: SkillExperiencesCardSkill;
  headingAs: HeadingRank;
  readOnly: boolean;
  details?: ReactNode;
}

const SkillExperiencePreviewItem = ({
  experience,
  skill,
  headingAs,
  readOnly,
  details,
}: SkillExperiencePreviewItemProps) => {
  const intl = useIntl();

  const itemProps = {
    index: 0,
    listLength: 1,
    headingAs,
    details,
    showEdit: false,
    renderTimelineAction: readOnly
      ? undefined
      : (experienceTitle: string) => (
          <ExperienceSkillFormDialog
            skill={skill}
            experienceQuery={experience}
            trigger={
              <PreviewList.EditButton
                label={intl.formatMessage(
                  {
                    defaultMessage: "Edit {experienceName}",
                    id: "CDV1Cw",
                    description: "Link text to edit a specific experience",
                  },
                  { experienceName: experienceTitle },
                )}
              />
            }
          />
        ),
  };

  if (isAwardExperience(experience)) {
    return <AwardPreviewListItem experienceQuery={experience} {...itemProps} />;
  }
  if (isCommunityExperience(experience)) {
    return (
      <CommunityPreviewListItem experienceQuery={experience} {...itemProps} />
    );
  }
  if (isEducationExperience(experience)) {
    return (
      <EducationPreviewListItem experienceQuery={experience} {...itemProps} />
    );
  }
  if (isPersonalExperience(experience)) {
    return (
      <PersonalPreviewListItem experienceQuery={experience} {...itemProps} />
    );
  }
  return <WorkPreviewListItem experienceQuery={experience} {...itemProps} />;
};

export default SkillExperiencePreviewItem;
