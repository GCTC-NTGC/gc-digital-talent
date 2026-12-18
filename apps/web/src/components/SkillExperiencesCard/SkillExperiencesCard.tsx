import PlusCircleIcon from "@heroicons/react/24/solid/PlusCircleIcon";
import type { ReactNode } from "react";
import { useIntl } from "react-intl";
import { tv } from "tailwind-variants";

import type { FragmentType } from "@gc-digital-talent/graphql";
import { getFragment, graphql } from "@gc-digital-talent/graphql";
import { commonMessages } from "@gc-digital-talent/i18n";
import type { HeadingRank } from "@gc-digital-talent/ui";
import {
  Button,
  Card,
  CardSeparator,
  Heading,
  Notice,
  incrementHeadingRank,
} from "@gc-digital-talent/ui";

import ExperienceSkillFormDialog from "~/components/ExperienceSkillFormDialog/ExperienceSkillFormDialog";
import { getExperienceSkills } from "~/utils/skillUtils";

import SkillExperienceRow from "./SkillExperienceRow";
import type { SkillExperiencesCardSkill } from "./types";

export const SkillExperiencesCardExperience_Fragment = graphql(/** GraphQL */ `
  fragment SkillExperiencesCardExperience on Experience {
    id
    skills {
      id
      experienceSkillRecord {
        details
      }
    }
    ...ExperienceSkillFormDialogExperience
    ...ExperienceSkillFormExperience
    ... on AwardExperience {
      issuedBy
      awardedDate
      ...AwardExperienceItem
    }
    ... on CommunityExperience {
      organization
      startDate
      endDate
      ...CommunityExperienceItem
    }
    ... on EducationExperience {
      institution
      startDate
      endDate
      ...EducationExperienceItem
    }
    ... on PersonalExperience {
      organization
      startDate
      endDate
      ...PersonalExperienceItem
    }
    ... on WorkExperience {
      organization
      startDate
      endDate
      employmentCategory {
        value
      }
      department {
        name {
          localized
        }
      }
      cafForce {
        label {
          localized
        }
      }
      ...WorkExperienceItem
    }
  }
`);

const experienceRows = tv({
  base: "-mx-6 border-t border-gray-100 dark:border-gray-700",
  variants: {
    flushBottom: {
      true: "-mb-6 overflow-hidden rounded-b-md",
    },
  },
});

interface SkillExperiencesCardProps {
  skill: SkillExperiencesCardSkill;
  experiencesQuery: FragmentType<
    typeof SkillExperiencesCardExperience_Fragment
  >[];
  headingAs?: HeadingRank;
  readOnly?: boolean;
  showDisclaimer?: boolean;
  disclaimerMessage?: ReactNode;
}

const SkillExperiencesCard = ({
  skill,
  experiencesQuery,
  headingAs = "h4",
  readOnly = false,
  showDisclaimer = false,
  disclaimerMessage,
}: SkillExperiencesCardProps) => {
  const intl = useIntl();
  const experiences = getFragment(
    SkillExperiencesCardExperience_Fragment,
    experiencesQuery,
  );

  const title =
    skill.name?.localized ?? intl.formatMessage(commonMessages.notAvailable);
  const skillExperiences = getExperienceSkills(experiences, skill);
  const availableExperiences = experiences.filter(
    (experience) =>
      !experience.skills?.some(
        (experienceSkill) => experienceSkill.id === skill.id,
      ),
  );
  const showFooter = !readOnly && availableExperiences.length > 0;

  return (
    <Card space="md" className="mt-6">
      <div className="pb-6">
        <Heading rank={headingAs} size="h6" className="mt-0">
          {title}
        </Heading>
        {skill.description?.localized && (
          <p className="mt-3">{skill.description.localized}</p>
        )}
        {skillExperiences.length === 0 && showDisclaimer && (
          <Notice.Root color="warning" className="mt-6">
            <Notice.Content>
              <p className="text-center">
                {disclaimerMessage ??
                  intl.formatMessage({
                    defaultMessage:
                      "This required skill must have at least 1 career timeline experience associated with it.",
                    id: "+lSoN3",
                    description:
                      "Message that appears when a required skill has no experiences linked to it",
                  })}
              </p>
            </Notice.Content>
          </Notice.Root>
        )}
      </div>
      {skillExperiences.length > 0 && (
        <div className={experienceRows({ flushBottom: !showFooter })}>
          {skillExperiences.map((experience) => (
            <SkillExperienceRow
              key={experience.id}
              experiences={[experience]}
              skill={skill}
              headingAs={incrementHeadingRank(headingAs)}
              readOnly={readOnly}
            />
          ))}
        </div>
      )}
      {showFooter && (
        <>
          <CardSeparator space="none" />
          <div className="pt-6">
            <ExperienceSkillFormDialog
              skill={skill}
              availableExperiencesQuery={availableExperiences}
              trigger={
                <Button
                  type="button"
                  color="primary"
                  mode="placeholder"
                  icon={PlusCircleIcon}
                  block
                >
                  {intl.formatMessage(
                    {
                      defaultMessage:
                        "Link an experience<hidden> to {skillName}</hidden>",
                      id: "9ENPbH",
                      description:
                        "Button text to open form to link an experience to a skill",
                    },
                    { skillName: title },
                  )}
                </Button>
              }
            />
          </div>
        </>
      )}
    </Card>
  );
};

export default SkillExperiencesCard;
