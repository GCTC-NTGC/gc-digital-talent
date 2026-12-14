import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { MockGraphqlDecorator } from "@gc-digital-talent/storybook-helpers";

import UnsubscribePage from "./UnsubscribePage";

const path = "/en/notifications/unsubscribe";
const validLink = `${path}?email=${encodeURIComponent("user@example.org")}&signature=mock-signature`;

const meta = {
  component: UnsubscribePage,
  decorators: [MockGraphqlDecorator],
  parameters: {
    defaultPath: {
      path,
      initialEntries: [validLink],
    },
    apiResponses: {
      UnsubscribeFromEmailNotifications: {
        data: {
          unsubscribeFromEmailNotifications: true,
        },
      },
    },
  },
} satisfies Meta<typeof UnsubscribePage>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The link has an email and signature: show the unsubscribe form. */
export const Form: Story = {};

/** The link is missing the email or signature: show an error notice. */
export const InvalidLink: Story = {
  parameters: {
    defaultPath: {
      path,
      initialEntries: [path],
    },
  },
};

/** The form was submitted and the mutation succeeded: show a success notice. */
export const Unsubscribed: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole("checkbox", { name: /application updates/i }),
    );
    await userEvent.click(
      await canvas.findByRole("checkbox", { name: /job alerts/i }),
    );
    await userEvent.click(
      canvas.getByRole("button", { name: /save my choices/i }),
    );
    await expect(
      await canvas.findByRole("heading", {
        name: /successfully unsubscribed/i,
      }),
    ).toBeInTheDocument();
  },
};
