import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { MockGraphqlDecorator } from "@gc-digital-talent/storybook-helpers";

import UnsubscribePage from "./UnsubscribePage";

const path = "/en/notifications/unsubscribe";
const baseLink = `${path}?userId=9b8f5c1e-3a2d-4f6b-8c7e-1d2a3b4c5d6e&signature=mock-signature`;
const validLink = `${baseLink}&firstname=Jane&hasWorkEmail=1`;

const meta = {
  component: UnsubscribePage,
  decorators: [MockGraphqlDecorator],
  parameters: {
    defaultPath: {
      path,
      initialEntries: [validLink],
    },
    apiResponses: {
      UnsubscribeUserFromEmailNotifications: {
        data: {
          unsubscribeUserFromEmailNotifications: true,
        },
      },
    },
  },
} satisfies Meta<typeof UnsubscribePage>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The link has a user ID and signature: show separate contact and work email choices. */
export const Form: Story = {};

/** The user has no verified work email: show only the contact email choices, without a greeting. */
export const NoWorkEmail: Story = {
  parameters: {
    defaultPath: {
      path,
      initialEntries: [`${baseLink}&hasWorkEmail=0`],
    },
  },
};

/** The link is missing the user ID or the signature: show an error notice. */
export const InvalidLink: Story = {
  parameters: {
    defaultPath: {
      path,
      initialEntries: [path],
    },
  },
};

/** The form was submitted with nothing chosen in either list: show an error. */
export const NothingChosen: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: /save my choices/i }),
    );
    await expect(
      await canvas.findAllByText(/choose at least one notification/i),
    ).toHaveLength(2);
  },
};

/** The form was submitted with choices for both emails: show a success notice for each. */
export const Unsubscribed: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const contactEmail = within(
      await canvas.findByRole("group", { name: /contact email/i }),
    );
    const workEmail = within(
      canvas.getByRole("group", { name: /work email/i }),
    );
    await userEvent.click(
      contactEmail.getByRole("checkbox", { name: /job alerts/i }),
    );
    await userEvent.click(
      workEmail.getByRole("checkbox", { name: /application updates/i }),
    );
    await userEvent.click(
      canvas.getByRole("button", { name: /save my choices/i }),
    );
    await expect(
      await canvas.findByText(/contact email is unsubscribed from job alerts/i),
    ).toBeInTheDocument();
    await expect(
      canvas.getByText(/work email is unsubscribed from application updates/i),
    ).toBeInTheDocument();
  },
};
