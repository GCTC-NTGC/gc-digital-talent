import BellAlertIcon from "@heroicons/react/24/outline/BellAlertIcon";
import { useIntl, defineMessage } from "react-intl";
import { useQuery } from "urql";

import { ROLE_NAME } from "@gc-digital-talent/auth";
import { useFeatureFlags } from "@gc-digital-talent/env";
import type { FragmentType } from "@gc-digital-talent/graphql";
import { getFragment, graphql } from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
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
import type { Status } from "~/components/StatusItem/StatusItem";
import StatusItem from "~/components/StatusItem/StatusItem";
import useBreadcrumbs from "~/hooks/useBreadcrumbs";
import useRoutes from "~/hooks/useRoutes";
import messages from "~/messages/profileMessages";

import AccountAndContactInformation from "./AccountAndContactInformation";
import { AccountSettingsPage as AccountSettingsPageDeprecated } from "./AccountSettingsPageDeprecated";
import NotificationSettings from "./NotificationSettings";

export const PersonalInformation_Fragment = graphql(/** GraphQL */ `
  fragment PersonalInformation on User {
    id
    enabledEmailNotifications
    enabledInAppNotifications
    ...AccountAndContactInformation
  }
`);

export type SectionKey =
  | "accountAndContact"
  | "notificationsAndAlerts"
  | "notificationSettings";

interface Section {
  id: string;
  title: string;
  status?: Status;
  parent?: SectionKey;
}

const pageTitle = defineMessage({
  defaultMessage: "Account settings",
  id: "2r9tuE",
  description: "Title for the account settings page",
});

const subTitle = defineMessage({
  defaultMessage:
    "Manage account information, notification settings and job alerts",
  id: "FBA2cQ",
  description: "Subtitle for the account settings page.",
});

interface AccountSettingsProps {
  personalInfoQuery: FragmentType<typeof PersonalInformation_Fragment>;
  canMigrateMyAccount: boolean;
}

export const AccountSettings = ({
  personalInfoQuery,
  canMigrateMyAccount,
}: AccountSettingsProps) => {
  const intl = useIntl();
  const paths = useRoutes();
  const featureFlags = useFeatureFlags();

  const personalInfo = getFragment(
    PersonalInformation_Fragment,
    personalInfoQuery,
  );

  const enabledEmailNotifications = unpackMaybes(
    personalInfo.enabledEmailNotifications,
  );
  const enabledInAppNotifications = unpackMaybes(
    personalInfo.enabledInAppNotifications,
  );

  const formattedPageTitle = intl.formatMessage(pageTitle);
  const formattedSubTitle = intl.formatMessage(subTitle);

  const sections: Record<SectionKey, Section> = {
    accountAndContact: {
      id: "account-and-contact",
      title: intl.formatMessage({
        defaultMessage: "Account and contact information",
        id: "sx79Vq",
        description:
          "Title for the account and contact information information section",
      }),
    },
    notificationsAndAlerts: {
      id: "notifications-and-alerts",
      title: intl.formatMessage({
        defaultMessage: "Notifications and alerts",
        id: "6EqvlL",
        description: "Title for the notifications and alerts.",
      }),
    },
    notificationSettings: {
      id: "notification-settings",
      parent: "notificationsAndAlerts",
      title: intl.formatMessage({
        defaultMessage: "Notification settings",
        id: "mZ1C/0",
        description: "Title for the notification settings.",
      }),
    },
  };

  const sectionEntries = Object.entries(sections) as [SectionKey, Section][];

  const renderSectionLink = (section: Section) =>
    section.status ? (
      <StatusItem
        asListItem={false}
        title={section.title}
        status={section.status}
        scrollTo={section.id}
      />
    ) : (
      <TableOfContents.AnchorLink id={section.id}>
        {section.title}
      </TableOfContents.AnchorLink>
    );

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
              {sectionEntries
                .filter(([, section]) => !section.parent)
                .map(([key, section]) => {
                  const subsections = sectionEntries.filter(
                    ([, sub]) => sub.parent === key,
                  );
                  return (
                    <TableOfContents.ListItem key={section.id}>
                      {renderSectionLink(section)}
                      {subsections.length > 0 && (
                        <TableOfContents.List space="sm">
                          {subsections.map(([, sub]) => (
                            <TableOfContents.ListItem key={sub.id}>
                              {renderSectionLink(sub)}
                            </TableOfContents.ListItem>
                          ))}
                        </TableOfContents.List>
                      )}
                    </TableOfContents.ListItem>
                  );
                })}
            </TableOfContents.List>
            <Separator space="sm" />
            <div className="flex flex-col gap-y-3">
              <Link href={paths.profile()}>
                {intl.formatMessage(navigationMessages.applicantProfile)}
              </Link>
              <Link href={paths.employeeVerification()}>
                {intl.formatMessage(navigationMessages.employeeProfileGC)}
              </Link>
            </div>
          </TableOfContents.Navigation>
          <TableOfContents.Content>
            <TableOfContents.Section id={sections.accountAndContact.id}>
              <AccountAndContactInformation query={personalInfo} />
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
                {sections.notificationsAndAlerts.title}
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
              <NotificationSettings
                id={sections.notificationSettings.id}
                enabledEmailNotifications={enabledEmailNotifications}
                enabledInAppNotifications={enabledInAppNotifications}
              />
            </TableOfContents.Section>
          </TableOfContents.Content>
        </TableOfContents.Wrapper>
      </Container>
    </>
  );
};

const AccountSettings_Query = graphql(/* GraphQL */ `
  query AccountSettings {
    me {
      ...PersonalInformation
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
          personalInfoQuery={data?.me}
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
