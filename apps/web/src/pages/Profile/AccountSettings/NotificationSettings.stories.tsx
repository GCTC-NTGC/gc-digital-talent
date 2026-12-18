import type { Meta, StoryObj } from "@storybook/react-vite";
import { within, userEvent } from "storybook/test";

import {
  makeFragmentData,
  NotificationFamily,
} from "@gc-digital-talent/graphql";
import { Container } from "@gc-digital-talent/ui";

import NotificationSettings, {
  NotificationSettings_Fragment,
} from "./NotificationSettings";

const makeUser = (isWorkEmailVerified: boolean) =>
  makeFragmentData(
    {
      __typename: "User",
      id: "00000000-0000-0000-0000-000000000000",
      isWorkEmailVerified,
      enabledInAppNotifications: [
        NotificationFamily.ApplicationUpdate,
        NotificationFamily.JobAlert,
      ],
      enabledEmailNotifications: [NotificationFamily.ApplicationUpdate],
      enabledWorkEmailNotifications: isWorkEmailVerified
        ? [NotificationFamily.SystemMessage, NotificationFamily.JobAlert]
        : [],
    },
    NotificationSettings_Fragment,
  );

const openForm: Story["play"] = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await userEvent.click(
    canvas.getByRole("button", { name: /update notification settings/i }),
  );
};

const meta = {
  component: NotificationSettings,
  args: {
    id: "notification-settings",
  },
  decorators: [
    (Story) => (
      <Container className="mt-18">
        <Story />
      </Container>
    ),
  ],
} satisfies Meta<typeof NotificationSettings>;

export default meta;

type Story = StoryObj<typeof meta>;

export const DisplayWithoutWorkEmail: Story = {
  args: {
    userQuery: makeUser(false),
  },
};

export const DisplayWithWorkEmail: Story = {
  args: {
    userQuery: makeUser(true),
  },
};

export const FormWithoutWorkEmail: Story = {
  args: {
    userQuery: makeUser(false),
  },
  play: openForm,
};

export const FormWithWorkEmail: Story = {
  args: {
    userQuery: makeUser(true),
  },
  play: openForm,
};
