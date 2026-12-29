import { faker } from "@faker-js/faker/locale/en";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { fakeUsers } from "@gc-digital-talent/fake-data";
import { Language, makeFragmentData } from "@gc-digital-talent/graphql";
import { Container } from "@gc-digital-talent/ui";

import { PersonalInfoBox_Fragment } from "~/components/PersonalInfoBox/PersonalInfoBox";

import { AccountAndContactInformation_Fragment } from "./AccountAndContactInformation";
import {
  AccountSettings,
  AccountSettings_Fragment,
} from "./AccountSettingsPage";
import { NotificationSettings_Fragment } from "./NotificationSettings";

faker.seed(0);

const user = fakeUsers(1)[0];

const meta = {
  component: AccountSettings,
  decorators: [
    (Comp) => (
      <Container className="mt-18">
        <Comp />
      </Container>
    ),
  ],
} satisfies Meta<typeof AccountSettings>;

export default meta;

type Story = StoryObj<typeof AccountSettings>;

const userId = "00000000-0000-0000-0000-000000000000";

const accountAndContactInformation = makeFragmentData(
  {
    __typename: "User",
    ...makeFragmentData(
      {
        __typename: "User",
        id: userId,
        firstName: user.firstName ?? null,
        lastName: user.lastName ?? null,
        telephone: user.telephone ?? null,
        email: user.email ?? null,
        preferredLang: {
          __typename: "LocalizedLanguage",
          value: Language.En,
          label: {
            __typename: "LocalizedString",
            localized: "English",
          },
        },
      },
      PersonalInfoBox_Fragment,
    ),
  },
  AccountAndContactInformation_Fragment,
);

const notificationSettings = makeFragmentData(
  {
    __typename: "User",
    id: userId,
    isWorkEmailVerified: user.isWorkEmailVerified ?? null,
    enabledEmailNotifications: user.enabledEmailNotifications ?? null,
    enabledWorkEmailNotifications: user.enabledWorkEmailNotifications ?? null,
    enabledInAppNotifications: user.enabledInAppNotifications ?? null,
  },
  NotificationSettings_Fragment,
);

export const Default: Story = {
  args: {
    canMigrateMyAccount: false,
    userQuery: makeFragmentData(
      {
        __typename: "User",
        id: userId,
        ...accountAndContactInformation,
        ...notificationSettings,
        " $fragmentRefs": {
          ...accountAndContactInformation[" $fragmentRefs"]!,
          ...notificationSettings[" $fragmentRefs"]!,
        },
      },
      AccountSettings_Fragment,
    ),
  },
};
