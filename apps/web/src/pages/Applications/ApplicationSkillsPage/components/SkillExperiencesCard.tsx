import PlusCircleIcon from "@heroicons/react/24/solid/PlusCircleIcon";
import type { ReactNode } from "react";
import { useIntl } from "react-intl";

import type {
  FragmentType,
  LocalizedString,
  SkillExperiencesCardExperienceFragment,
} from "@gc-digital-talent/graphql";
import { getFragment, graphql } from "@gc-digital-talent/graphql";
import { getLocalizedName } from "@gc-digital-talent/i18n";
import type { HeadingRank } from "@gc-digital-talent/ui";
import {
  Button,
  Card,
  CardSeparator,
  Heading,
  Notice,
  PreviewList,
  incrementHeadingRank,
} from "@gc-digital-talent/ui";

import AwardPreviewListItem from "~/components/ExperienceListCard/AwardPreviewListItem";
import CommunityPreviewListItem from "~/components/ExperienceListCard/CommunityPreviewListItem";
import EducationPreviewListItem from "~/components/ExperienceListCard/EducationPreviewListItem";
import PersonalPreviewListItem from "~/components/ExperienceListCard/PersonalPreviewListItem";
import WorkPreviewListItem from "~/components/ExperienceListCard/WorkPreviewListItem";
import ExperienceSkillFormDialog from "~/components/ExperienceSkillFormDialog/ExperienceSkillFormDialog";
import useRoutes from "~/hooks/useRoutes";
import {
  isAwardExperience,
  isCommunityExperience,
  isEducationExperience,
  isPersonalExperience,
} from "~/utils/experienceUtils";
import { getExperienceSkills } from "~/utils/skillUtils";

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
      ...AwardExperienceItem
    }
    ... on CommunityExperience {
      ...CommunityExperienceItem
    }
    ... on EducationExperience {
      ...EducationExperienceItem
    }
    ... on PersonalExperience {
      ...PersonalExperienceItem
    }
    ... on WorkExperience {
      ...WorkExperienceItem
    }
  }
`);

interface SkillExperiencesCardSkill {
  id: string;
  name?: LocalizedString | null;
  description?: LocalizedString | null;
}

interface SkillExperiencePreviewItemProps {
  experience: SkillExperiencesCardExperienceFragment;
  skill: SkillExperiencesCardSkill;
  applicationId: string;
  headingAs: HeadingRank;
  hideEdit: boolean;
}

const SkillExperiencePreviewItem = ({
  experience,
  skill,
  applicationId,
  headingAs,
  hideEdit,
}: SkillExperiencePreviewItemProps) => {
  const intl = useIntl();
  const paths = useRoutes();

  const itemProps = {
    index: 0,
    listLength: 1,
    headingAs,
    editPath: paths.editExperience(experience.id, { applicationId }),
    showEdit: !hideEdit,
    renderAction: hideEdit
      ? undefined
      : (experienceTitle: string) => (
          <ExperienceSkillFormDialog
            skill={skill}
            experienceQuery={experience}
            trigger={
              <PreviewList.Button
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

interface SkillExperiencesCardProps {
  skill: SkillExperiencesCardSkill;
  experiencesQuery: FragmentType<
    typeof SkillExperiencesCardExperience_Fragment
  >[];
  applicationId: string;
  headingAs?: HeadingRank;
  hideConnectButton?: boolean;
  hideEdit?: boolean;
  showDisclaimer?: boolean;
  disclaimerMessage?: ReactNode;
}

const SkillExperiencesCard = ({
  skill,
  experiencesQuery,
  applicationId,
  headingAs = "h4",
  hideConnectButton = false,
  hideEdit = false,
  showDisclaimer = false,
  disclaimerMessage,
}: SkillExperiencesCardProps) => {
  const intl = useIntl();
  const experienceHeadingRank = incrementHeadingRank(headingAs);
  const detailsHeadingRank = incrementHeadingRank(experienceHeadingRank);
  const experiences = getFragment(
    SkillExperiencesCardExperience_Fragment,
    experiencesQuery,
  );

  const title = getLocalizedName(skill.name, intl);
  const skillExperiences = getExperienceSkills(experiences, skill);
  const availableExperiences = experiences.filter(
    (experience) =>
      !skillExperiences.some(
        (skillExperience) => skillExperience.id === experience.id,
      ),
  );

  return (
    <Card space="md" className="mt-6">
      <div className="pb-6">
        <Heading rank={headingAs} size="h6" className="mt-0">
          {title}
        </Heading>
        {skill.description && (
          <p className="mt-3">{getLocalizedName(skill.description, intl)}</p>
        )}
        {skillExperiences.length === 0 && showDisclaimer && (
          <Notice.Root color="warning" className="mt-6">
            <Notice.Content>
              {disclaimerMessage ?? (
                <p className="text-center">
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
        )}
      </div>
      {skillExperiences.length > 0 && (
        <div className="-mx-6 border-t border-gray-100 dark:border-gray-700">
          {skillExperiences.map((experience) => {
            const details = experience.skills?.find(
              (experienceSkill) => experienceSkill.id === skill.id,
            )?.experienceSkillRecord?.details;

            return (
              <div
                key={experience.id}
                className="p-6 not-last:border-b not-last:border-b-gray-100 odd:bg-gray-100/30 dark:not-last:border-b-gray-700 dark:odd:bg-gray-700/50 dark:even:bg-gray-700/30"
              >
                <PreviewList.Root>
                  <SkillExperiencePreviewItem
                    experience={experience}
                    skill={skill}
                    applicationId={applicationId}
                    headingAs={experienceHeadingRank}
                    hideEdit={hideEdit}
                  />
                </PreviewList.Root>
                {details && (
                  <div className="mt-6 pl-[--spacing(6.9)]">
                    <Heading
                      rank={detailsHeadingRank}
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
                        { skillName: title },
                      )}
                    </Heading>
                    <p>{details}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      {!hideConnectButton && availableExperiences.length > 0 && (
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
