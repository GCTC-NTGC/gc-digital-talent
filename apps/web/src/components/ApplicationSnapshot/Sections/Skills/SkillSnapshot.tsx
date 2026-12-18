import { useIntl } from "react-intl";
import { Fragment } from "react/jsx-runtime";

import type {
  FragmentType,
  SkillExperiencesCardExperienceFragment,
} from "@gc-digital-talent/graphql";
import {
  getFragment,
  graphql,
  makeFragmentData,
} from "@gc-digital-talent/graphql";
import { commonMessages } from "@gc-digital-talent/i18n";
import { Heading, Notice } from "@gc-digital-talent/ui";

import ExperienceCardV1 from "~/components/ExperienceCard/SnapshotV1/ExperienceCardV1";
import SkillExperienceRow from "~/pages/Applications/ApplicationSkillsPage/components/SkillExperiencesCard/SkillExperienceRow";
import { SkillExperiencesCardExperience_Fragment } from "~/pages/Applications/ApplicationSkillsPage/components/SkillExperiencesCard/SkillExperiencesCard";
import type { SnapshotExperience } from "~/utils/experienceUtils";
import { groupExperiencesBySkill } from "~/utils/skillUtils";

interface SnapshotSkill {
  id: string;
}

interface SkillExperiencesProps {
  skill: SnapshotSkill;
  experiences: SnapshotExperience[];
  snapshotVersion: number | undefined;
}

const SkillExperiences = ({
  skill,
  experiences,
  snapshotVersion,
}: SkillExperiencesProps) => {
  const intl = useIntl();

  if (experiences.length <= 0) {
    return (
      <Notice.Root color="warning">
        <Notice.Content>
          <p>
            {intl.formatMessage({
              defaultMessage:
                "There are no experiences attached to this skill.",
              id: "XrfkBm",
              description:
                "Message displayed when no experiences have been attached to a skill",
            })}
          </p>
        </Notice.Content>
      </Notice.Root>
    );
  }

  return (
    <div className="flex flex-col gap-y-3">
      {experiences.map((experience) =>
        !snapshotVersion || snapshotVersion === 1 ? (
          <ExperienceCardV1
            id={`skill-${skill.id}-experience-${experience.id}`}
            key={experience.id}
            experience={experience}
            headingRank="h5"
            showSkills={skill}
            hideDetails
          />
        ) : (
          <SkillExperienceRow
            key={`skill-${skill.id}-experience-${experience.id}`}
            experience={makeFragmentData(
              experience as SkillExperiencesCardExperienceFragment,
              SkillExperiencesCardExperience_Fragment,
            )}
            headingAs="h5"
            skill={skill}
            readOnly
          />
        ),
      )}
    </div>
  );
};

const SkillSnapshot_Fragment = graphql(/** GraphQL */ `
  fragment SkillSnapshot on Skill {
    id
    name {
      localized
    }
    description {
      localized
    }
  }
`);

interface SkillSnapshotProps {
  query: FragmentType<typeof SkillSnapshot_Fragment>[];
  experiences: SnapshotExperience[];
  snapshotVersion: number | undefined;
}

const SkillSnapshot = ({
  query,
  experiences,
  snapshotVersion,
}: SkillSnapshotProps) => {
  const intl = useIntl();
  const notAvailable = intl.formatMessage(commonMessages.notAvailable);
  const skills = getFragment(SkillSnapshot_Fragment, query);

  if (skills.length <= 0) {
    return <p>{notAvailable}</p>;
  }

  const experiencesBySkill = groupExperiencesBySkill(experiences, skills);

  return experiencesBySkill.map(({ skill, experiences: exps }) => (
    <Fragment key={skill.id}>
      <Heading rank="h4" size="h6" className="mt-6">
        {skill.name?.localized ?? notAvailable}
      </Heading>
      {skill.description?.localized && (
        <p className="mb-6">{skill.description.localized}</p>
      )}

      <SkillExperiences
        skill={skill}
        experiences={exps}
        snapshotVersion={snapshotVersion}
      />
    </Fragment>
  ));
};

export default SkillSnapshot;
