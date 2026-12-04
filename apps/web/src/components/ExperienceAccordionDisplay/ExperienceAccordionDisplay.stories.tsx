import type { Meta, StoryObj } from "@storybook/react-vite";
import { faker } from "@faker-js/faker";
import NewspaperIcon from "@heroicons/react/24/outline/NewspaperIcon";

import { allModes } from "@gc-digital-talent/storybook-helpers";

import ExperienceAccordionDisplay from "./ExperienceAccordionDisplay";

faker.seed(0);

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
} satisfies Meta<typeof ExperienceAccordionDisplay>;

export default meta;

export const Default: StoryObj<typeof ExperienceAccordionDisplay> = {
  render: () => (
    <ExperienceAccordionDisplay
      headingProps={{ icon: NewspaperIcon, color: "primary", size: "h3" }}
      heading="Career experience"
      description="This section allows you to..."
    />
  ),
};
