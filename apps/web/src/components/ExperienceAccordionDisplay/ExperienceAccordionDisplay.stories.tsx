import type { Meta, StoryObj } from "@storybook/react-vite";
import { faker } from "@faker-js/faker";
import NewspaperIcon from "@heroicons/react/24/outline/NewspaperIcon";

import { allModes } from "@gc-digital-talent/storybook-helpers";
import { fakeExperiences } from "@gc-digital-talent/fake-data";
import { makeFragmentData } from "@gc-digital-talent/graphql";

import ExperienceAccordionDisplay, {
  ExperienceAccordionDisplay_Fragment,
} from "./ExperienceAccordionDisplay";

faker.seed(0);
const mockExperiences = fakeExperiences(10);

const meta = {
  component: ExperienceAccordionDisplay,
  parameters: {
    chromatic: {
      modes: {
        light: allModes.light,
        dark: allModes.dark,
      },
    },
  },
  args: {
    headingProps: { icon: NewspaperIcon, color: "primary", size: "h3" },
    heading: "Career experience",
    description: "This section allows you to...",
    experiencesQuery: [],
  },
} satisfies Meta<typeof ExperienceAccordionDisplay>;

export default meta;

type Story = StoryObj<typeof ExperienceAccordionDisplay>;

export const WithExperiences: Story = {
  args: {
    experiencesQuery: mockExperiences.map((experience) =>
      makeFragmentData(experience, ExperienceAccordionDisplay_Fragment),
    ),
  },
};

export const NoExperiences: Story = {
  args: {
    experiencesQuery: [],
  },
};
