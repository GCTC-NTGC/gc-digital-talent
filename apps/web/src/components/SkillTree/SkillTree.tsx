import type { ReactNode } from "react";
import { useIntl } from "react-intl";

import type { FragmentType, LocalizedString } from "@gc-digital-talent/graphql";
import { getFragment, graphql } from "@gc-digital-talent/graphql";
import { commonMessages } from "@gc-digital-talent/i18n";
import type { HeadingRank } from "@gc-digital-talent/ui";
import {
  Button,
  Card,
  Heading,
  TreeView,
  Notice,
  incrementHeadingRank,
} from "@gc-digital-talent/ui";

import ExperienceCard from "~/components/ExperienceCard/ExperienceCard";
import ExperienceSkillFormDialog from "~/components/ExperienceSkillFormDialog/ExperienceSkillFormDialog";
import type { ExperienceWithSkills } from "~/utils/skillUtils";
import { getExperienceSkills } from "~/utils/skillUtils";

export interface SkillTreeSkill {
  id: string;
  name?: LocalizedString | null;
  description?: LocalizedString | null;
}

const filterExperienceSkills = <T extends ExperienceWithSkills>(
  experience: T,
  skill: SkillTreeSkill,
) => {
  return {
    ...experience,
    skills: experience.skills?.filter(
      (experienceSkill) => experienceSkill.id === skill.id,
    ),
  };
};

export const SkillTreeExperience_Fragment = graphql(/** GraphQL */ `
  fragment SkillTreeExperience on Experience {
    id
    skills {
      id
    }
    ...ExperienceSkillFormDialogExperience
    ...ExperienceCard
  }
`);

interface SkillTreeProps {
  skill: SkillTreeSkill;
  experiencesQuery: FragmentType<typeof SkillTreeExperience_Fragment>[];
  headingAs?: HeadingRank;
  hideConnectButton?: boolean;
  hideEdit?: boolean;
  showDisclaimer?: boolean;
  disclaimerMessage?: ReactNode;
}

const SkillTree = ({
  skill,
  experiencesQuery,
  headingAs = "h4",
  disclaimerMessage,
  hideConnectButton = false,
  hideEdit = false,
  showDisclaimer = false,
}: SkillTreeProps) => {
  const intl = useIntl();
  const contentHeadingRank = incrementHeadingRank(headingAs);
  const experiences = getFragment(
    SkillTreeExperience_Fragment,
    experiencesQuery,
  );

  const title =
    skill.name?.localized ?? intl.formatMessage(commonMessages.notAvailable);
  const skillExperiences = getExperienceSkills(experiences, skill);
  const availableExperiences = experiences.filter(
    (exp) =>
      !skillExperiences.find(
        (existingExperience) => existingExperience.id === exp.id,
      ),
  );

  const disclaimer = showDisclaimer ? (
    <TreeView.Item>
      <Notice.Root color="warning">
        <Notice.Content>
          {disclaimerMessage ?? (
            <p>
              {intl.formatMessage({
                defaultMessage:
                  "This required skill must have at least 1 career timeline experience associated with it.",
                id: "+lSoN3",
                description:
                  "Message that appears when a required skill has no experiences linked to it",
              })}
            </p>
          )}
        </Notice.Content>
      </Notice.Root>
    </TreeView.Item>
  ) : null;

  return (
    <TreeView.Root className="mt-6">
      <TreeView.Head>
        <Card>
          <Heading rank={headingAs} size="h6" className="mt-0">
            {title}
          </Heading>
          {skill.description && (
            <p>
              {skill.description?.localized ??
                intl.formatMessage(commonMessages.notAvailable)}
            </p>
          )}
        </Card>
      </TreeView.Head>
      {skillExperiences.length ? (
        <>
          {skillExperiences.map((experience) => (
            <TreeView.Item key={experience.id}>
              <ExperienceCard
                experienceQuery={filterExperienceSkills(experience, skill)}
                headingRank={contentHeadingRank}
                showEdit={!hideEdit}
                showSkills={skill}
                linkTo={skill}
                editMode="dialog"
              />
            </TreeView.Item>
          ))}
        </>
      ) : (
        disclaimer
      )}
      {!hideConnectButton && availableExperiences.length > 0 ? (
        <TreeView.Item>
          <ExperienceSkillFormDialog
            skill={skill}
            availableExperiencesQuery={availableExperiences}
            trigger={
              <Button type="button" color="primary" mode="placeholder" block>
                {intl.formatMessage(
                  {
                    defaultMessage:
                      "Connect a career timeline experience<hidden> to {skillName}</hidden>",
                    id: "fRwqM9",
                    description:
                      "Button text to open form to connect an experience to a skill",
                  },
                  { skillName: title },
                )}
              </Button>
            }
          />
        </TreeView.Item>
      ) : null}
    </TreeView.Root>
  );
};

export default SkillTree;
