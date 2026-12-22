import { faker } from "@faker-js/faker/locale/en";
import type { Meta, StoryFn } from "@storybook/react-vite";

import {
  fakePoolCandidates,
  fakeExperiences,
  fakePoolSkills,
  toLocalizedEnum,
} from "@gc-digital-talent/fake-data";
import type { Application_PoolCandidateFragment as ApplicationPoolCandidateFragmentType } from "@gc-digital-talent/graphql";
import { makeFragmentData, PoolSkillType } from "@gc-digital-talent/graphql";
import { notEmpty } from "@gc-digital-talent/helpers";

import type { ApplicationSkillsProps } from "./ApplicationSkillsPage";
import {
  ApplicationSkills,
  ApplicationSkillsExperience_Fragment,
} from "./ApplicationSkillsPage";

faker.seed(0);

const fakePoolCandidate = fakePoolCandidates(
  1,
)[0] as ApplicationPoolCandidateFragmentType;
fakePoolCandidate.submittedAt = null;
const fakeUser = fakePoolCandidate.user;
const mockExperiences = fakeExperiences(5);
const experienceSkills = mockExperiences
  .filter(notEmpty)
  .map((experience) => experience.skills)
  .filter(notEmpty)
  .flatMap((skill) => skill);
const mockPoolSkills = fakePoolSkills(experienceSkills.length);

const noSkills: ApplicationSkillsProps = {
  application: {
    ...fakePoolCandidate,
    user: {
      ...fakeUser,
      experiences: mockExperiences,
    },
  },
  experiencesQuery: mockExperiences.map((e) =>
    makeFragmentData(e, ApplicationSkillsExperience_Fragment),
  ),
};

const hasExperiencesProps: ApplicationSkillsProps = {
  application: {
    ...fakePoolCandidate,
    user: {
      ...fakeUser,
      experiences: mockExperiences,
    },
    pool: {
      ...fakePoolCandidate.pool,
      poolSkills: experienceSkills.map((skill, index) => ({
        ...mockPoolSkills[index],
        type: toLocalizedEnum(
          index % 2 === 0
            ? PoolSkillType.Essential
            : PoolSkillType.Nonessential,
          "LocalizedPoolSkillType",
        ),
        skill,
      })),
    },
  },
  experiencesQuery: mockExperiences.map((e) =>
    makeFragmentData(e, ApplicationSkillsExperience_Fragment),
  ),
};

export default {
  component: ApplicationSkills,
  parameters: {
    design: {
      type: "figma",
      url: "https://www.figma.com/design/HGYVfOE7KIrENXUC278ecZ/Application--05---Skill-requirements--Applicants-?node-id=4001-1892&p=f&m=dev",
    },
  },
} as Meta<typeof ApplicationSkills>;

const Template: StoryFn<typeof ApplicationSkills> = (props) => (
  <ApplicationSkills {...props} />
);

export const NoSkills = Template.bind({});
NoSkills.args = noSkills;

export const HasExperiences = Template.bind({});
HasExperiences.args = hasExperiencesProps;
