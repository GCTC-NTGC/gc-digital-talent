import BellAlertIcon from "@heroicons/react/24/outline/BellAlertIcon";
import { useIntl, defineMessage } from "react-intl";
import { useQuery } from "urql";

import { ROLE_NAME } from "@gc-digital-talent/auth";
import { useFeatureFlags } from "@gc-digital-talent/env";
import type { FragmentType } from "@gc-digital-talent/graphql";
import { getFragment, graphql } from "@gc-digital-talent/graphql";
import { commonMessages, navigationMessages } from "@gc-digital-talent/i18n";
import {
  Container,
  Link,
  NotFound,
  Pending,
  Separator,
  TableOfContents,
} from "@gc-digital-talent/ui";

import Hero from "~/components/Hero";
import MigrationNotPossibleNotice from "~/components/InAppMigration/MigrationNotPossibleNotice";
import MigrationPossibleNotice from "~/components/InAppMigration/MigrationPossibleNotice";
import RequireAuth from "~/components/RequireAuth/RequireAuth";
import SEO from "~/components/SEO/SEO";
import useBreadcrumbs from "~/hooks/useBreadcrumbs";
import useRoutes from "~/hooks/useRoutes";
import messages from "~/messages/profileMessages";

import AccountAndContactInformation from "./AccountAndContactInformation";
import { AccountSettingsPage as AccountSettingsPageDeprecated } from "./AccountSettingsPageDeprecated";
import { sections } from "./nav";
import NotificationSettings from "./NotificationSettings";

export const AccountSettings_Fragment = graphql(/** GraphQL */ `
  fragment AccountSettings on User {
    id
    ...AccountAndContactInformation
    ...NotificationSettings
  }
`);

const pageTitle = defineMessage({
  defaultMessage: "Account settings",
  id: "2r9tuE",
  description: "Title for the account settings page",
});

const subTitle = defineMessage({
  defaultMessage:
    "Manage account information, notification settings, and job alerts",
  id: "BGg6Cb",
  description: "Subtitle for the account settings page.",
});

export const sections = {
  accountAndContact: {
    id: "account-and-contact",
    title: defineMessage({
      defaultMessage: "Account and contact information",
      id: "sx79Vq",
      description:
        "Title for the account and contact information information section",
    }),
  },
  notificationsAndAlerts: {
    id: "notifications-and-alerts",
    title: defineMessage({
      defaultMessage: "Notifications and alerts",
      id: "6EqvlL",
      description: "Title for the notifications and alerts.",
    }),
  },
  notificationSettings: {
    id: "notification-settings",
    title: defineMessage({
      defaultMessage: "Notification settings",
      id: "mZ1C/0",
      description: "Title for the notification settings.",
    }),
  },
  manageJobAlerts: {
    id: "manage-job-alerts",
    title: defineMessage({
      defaultMessage: "Manage job alerts",
      id: "Wzf+SZ",
      description: "Title for the job alerts.",
    }),
  },
};

interface AccountSettingsProps {
  userQuery: FragmentType<typeof AccountSettings_Fragment>;
  canMigrateMyAccount: boolean;
}

export const AccountSettings = ({
  userQuery,
  canMigrateMyAccount,
}: AccountSettingsProps) => {
  const intl = useIntl();
  const paths = useRoutes();
  const featureFlags = useFeatureFlags();

  const user = getFragment(AccountSettings_Fragment, userQuery);

  const formattedPageTitle = intl.formatMessage(pageTitle);
  const formattedSubTitle = intl.formatMessage(subTitle);

  const crumbs = useBreadcrumbs({
    crumbs: [
      {
        label: formattedPageTitle,
        url: paths.accountSettings(),
      },
    ],
  });

  return (
    <>
      <SEO title={formattedPageTitle} description={formattedSubTitle} />
      <Hero
        title={formattedPageTitle}
        subtitle={formattedSubTitle}
        crumbs={crumbs}
      />
      <Container className="my-18">
        <TableOfContents.Wrapper>
          <TableOfContents.Navigation>
            <TableOfContents.List>
              <TableOfContents.ListItem>
                <TableOfContents.AnchorLink id={sections.accountAndContact.id}>
                  {intl.formatMessage(sections.accountAndContact.title)}
                </TableOfContents.AnchorLink>
              </TableOfContents.ListItem>
              <TableOfContents.ListItem>
                <TableOfContents.AnchorLink
                  id={sections.notificationsAndAlerts.id}
                >
                  {intl.formatMessage(sections.notificationsAndAlerts.title)}
                </TableOfContents.AnchorLink>
                <TableOfContents.List space="sm">
                  <TableOfContents.ListItem>
                    <TableOfContents.AnchorLink
                      id={sections.notificationSettings.id}
                    >
                      {intl.formatMessage(sections.notificationSettings.title)}
                    </TableOfContents.AnchorLink>
                  </TableOfContents.ListItem>
                </TableOfContents.List>
              </TableOfContents.ListItem>
            </TableOfContents.List>
            <Separator space="sm" />
            <div className="flex flex-col gap-y-3">
              <Link href={paths.profile()} className="font-bold">
                {intl.formatMessage(navigationMessages.applicantProfile)}
              </Link>
              <Link href={paths.employeeVerification()} className="font-bold">
                {intl.formatMessage(navigationMessages.employeeProfileGC)}
              </Link>
            </div>
          </TableOfContents.Navigation>
          <TableOfContents.Content>
            <TableOfContents.Section id={sections.accountAndContact.id}>
              <AccountAndContactInformation query={user} />
            </TableOfContents.Section>
            {featureFlags.authInAppMigration ? (
              <div className="mt-12 xs:mt-18">
                {canMigrateMyAccount ? (
                  <MigrationPossibleNotice />
                ) : (
                  <MigrationNotPossibleNotice />
                )}
              </div>
            ) : null}
            <TableOfContents.Section
              id={sections.notificationsAndAlerts.id}
              className="mt-12 xs:mt-18"
            >
              <TableOfContents.Heading
                icon={BellAlertIcon}
                color="primary"
                className="mt-0 mb-6"
              >
                {intl.formatMessage(sections.notificationsAndAlerts.title)}
              </TableOfContents.Heading>
              <p className="mb-6">
                {intl.formatMessage({
                  defaultMessage:
                    "The settings provided in this section allow you to control the types of notifications you receive and where they are delivered. Email notifications are delivered to the contact email provided on your profile, while in-app notifications are delivered to the notification pane found in the main menu.",
                  id: "J/gp3y",
                  description:
                    "Subtitle for notification settings section on account settings page.",
                })}
              </p>
              <NotificationSettings userQuery={user} />
            </TableOfContents.Section>
          </TableOfContents.Content>
        </TableOfContents.Wrapper>
      </Container>
    </>
  );
};

const AccountSettings_Query = graphql(/* GraphQL */ `
  query AccountSettingsPage {
    me {
      ...AccountSettings
    }
    canMigrateMyAccount
  }
`);

const AccountSettingsPage = () => {
  const intl = useIntl();
  const [{ data, fetching, error }] = useQuery({
    query: AccountSettings_Query,
  });

  return (
    <Pending fetching={fetching} error={error}>
      {data?.me ? (
        <AccountSettings
          userQuery={data?.me}
          canMigrateMyAccount={data.canMigrateMyAccount}
        />
      ) : (
        <NotFound headingMessage={intl.formatMessage(commonMessages.notFound)}>
          <p>{intl.formatMessage(messages.userNotFound)}</p>
        </NotFound>
      )}
    </Pending>
  );
};

const Component = () => {
  const featureFlags = useFeatureFlags();

  return (
    <RequireAuth roles={[ROLE_NAME.BaseUser]}>
      {featureFlags.jobAlerts2 ? (
        <AccountSettingsPage />
      ) : (
        <AccountSettingsPageDeprecated />
      )}
    </RequireAuth>
  );
};

Component.displayName = "AccountSettingsPage";

export default Component;
