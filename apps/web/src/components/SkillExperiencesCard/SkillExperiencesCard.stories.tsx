import { faker } from "@faker-js/faker/locale/en";
import type { Meta, StoryFn } from "@storybook/react-vite";

import { fakeExperiences, fakeSkills } from "@gc-digital-talent/fake-data";
import { makeFragmentData } from "@gc-digital-talent/graphql";
import { MockGraphqlDecorator } from "@gc-digital-talent/storybook-helpers";

import SkillExperiencesCard, {
  SkillExperiencesCardExperience_Fragment,
} from "./SkillExperiencesCard";

faker.seed(0);

const mockSkill = fakeSkills(1)[0];
const mockExperiences = fakeExperiences(3).map((experience) => ({
  ...experience,
  skills: [
    {
      ...mockSkill,
      experienceSkillRecord: {
        __typename: "ExperienceSkillRecord" as const,
        details: faker.lorem.sentences(2),
      },
    },
  ],
}));

export default {
  component: SkillExperiencesCard,
  decorators: [MockGraphqlDecorator],
  args: {
    skill: mockSkill,
    experiencesQuery: mockExperiences.map((experience) =>
      makeFragmentData(experience, SkillExperiencesCardExperience_Fragment),
    ),
  },
} as Meta<typeof SkillExperiencesCard>;

const Template: StoryFn<typeof SkillExperiencesCard> = (args) => (
  <SkillExperiencesCard {...args} />
);

export const Editable = Template.bind({});

export const ReadOnly = Template.bind({});
ReadOnly.args = {
  readOnly: true,
};
