import { useIntl } from "react-intl";

import {
  getFragment,
  graphql,
  NotificationFamily,
  type FragmentType,
} from "@gc-digital-talent/graphql";
import {
  Button,
  Card,
  Heading,
  Separator,
  TableOfContents,
} from "@gc-digital-talent/ui";

import BoolCheckIcon from "~/components/BoolCheckIcon/BoolCheckIcon";

export const NotificationSettings_Fragment = graphql(/** GraphQL */ `
  fragment NotificationSettings on User {
    id
    enabledEmailNotifications
    enabledWorkEmailNotifications
    enabledInAppNotifications
  }
`);

interface NotificationSettingsProps {
  id: string;
  userQuery: FragmentType<typeof NotificationSettings_Fragment>;
}

const NotificationSettings = ({ id, userQuery }: NotificationSettingsProps) => {
  const intl = useIntl();

  const {
    enabledEmailNotifications,
    enabledWorkEmailNotifications,
    enabledInAppNotifications,
  } = getFragment(NotificationSettings_Fragment, userQuery);

  return (
    <TableOfContents.Section id={id}>
      <Card space="lg">
        <Heading rank="h3" size="h6" className="mt-0 mb-3">
          {intl.formatMessage({
            defaultMessage: "Notification settings",
            id: "mZ1C/0",
            description: "Title for the notification settings.",
          })}
        </Heading>
        <p className="mb-9">
          {intl.formatMessage({
            defaultMessage:
              "You choose when and how you receive notifications. In-app notifications appear in the notification pane located in the main menu.",
            id: "Z2N5/S",
            description: "Subtitle for notification settings section",
          })}
        </p>
        <div className="flex flex-col gap-9">
          <div>
            <p className="font-bold">
              {intl.formatMessage({
                defaultMessage: "System messages",
                id: "HBmwNb",
                description: "Title for system messages checklist",
              })}
            </p>
            <p className="mb-3 text-gray-600 dark:text-gray-100">
              {intl.formatMessage({
                defaultMessage:
                  "These notifications are always enabled and include email verification and other important communications. You can choose to also have them sent to a verified work email.",
                id: "XStmKQ",
                description: "Subtitle for system messages checklist",
              })}
            </p>
            <div className="flex flex-col xs:flex-row xs:gap-6">
              <BoolCheckIcon value={true}>
                {intl.formatMessage({
                  defaultMessage: "In-app",
                  id: "l0aGCz",
                  description: "Title for in app notifications",
                })}
              </BoolCheckIcon>
              <BoolCheckIcon value={true}>
                {intl.formatMessage({
                  defaultMessage: "Contact email",
                  id: "DNLEfN",
                  description: "Title of contact email",
                })}
              </BoolCheckIcon>
              <BoolCheckIcon
                value={enabledWorkEmailNotifications?.includes(
                  NotificationFamily.SystemMessage,
                )}
              >
                {intl.formatMessage({
                  defaultMessage: "Work email",
                  id: "tj9Dz3",
                  description: "Work email label",
                })}
              </BoolCheckIcon>
            </div>
          </div>
          <div>
            <p className="font-bold">
              {intl.formatMessage({
                defaultMessage: "Application updates",
                id: "v21LPW",
                description: "Title for application updates checklist",
              })}
            </p>
            <p className="mb-3 text-gray-600 dark:text-gray-100">
              {intl.formatMessage({
                defaultMessage:
                  "These notifications include updates to applications you’ve started or submitted.",
                id: "rahjfN",
                description: "Subtitle for application updates checklist",
              })}
            </p>
            <div className="flex flex-col xs:flex-row xs:gap-6">
              <BoolCheckIcon
                value={enabledInAppNotifications?.includes(
                  NotificationFamily.ApplicationUpdate,
                )}
              >
                {intl.formatMessage({
                  defaultMessage: "In-app",
                  id: "l0aGCz",
                  description: "Title for in app notifications",
                })}
              </BoolCheckIcon>
              <BoolCheckIcon
                value={enabledEmailNotifications?.includes(
                  NotificationFamily.ApplicationUpdate,
                )}
              >
                {intl.formatMessage({
                  defaultMessage: "Contact email",
                  id: "DNLEfN",
                  description: "Title of contact email",
                })}
              </BoolCheckIcon>
              <BoolCheckIcon
                value={enabledWorkEmailNotifications?.includes(
                  NotificationFamily.ApplicationUpdate,
                )}
              >
                {intl.formatMessage({
                  defaultMessage: "Work email",
                  id: "tj9Dz3",
                  description: "Work email label",
                })}
              </BoolCheckIcon>
            </div>
          </div>
          <div>
            <p className="font-bold">
              {intl.formatMessage({
                defaultMessage: "Job alerts",
                id: "fRoNIK",
                description: "Title for job alerts checklist",
              })}
            </p>
            <p className="mb-3 text-gray-600 dark:text-gray-100">
              {intl.formatMessage({
                defaultMessage:
                  "These notifications are sent based on job alerts you’ve created. You can pause or delete job alerts in the job alerts section.",
                id: "4VCrnU",
                description: "Subtitle for job alerts checklist",
              })}
            </p>
            <div className="mb-9 flex flex-col xs:flex-row xs:gap-6">
              <BoolCheckIcon
                value={enabledInAppNotifications?.includes(
                  NotificationFamily.JobAlert,
                )}
              >
                {intl.formatMessage({
                  defaultMessage: "In-app",
                  id: "l0aGCz",
                  description: "Title for in app notifications",
                })}
              </BoolCheckIcon>
              <BoolCheckIcon
                value={enabledEmailNotifications?.includes(
                  NotificationFamily.JobAlert,
                )}
              >
                {intl.formatMessage({
                  defaultMessage: "Contact email",
                  id: "DNLEfN",
                  description: "Title of contact email",
                })}
              </BoolCheckIcon>
              <BoolCheckIcon
                value={enabledWorkEmailNotifications?.includes(
                  NotificationFamily.JobAlert,
                )}
              >
                {intl.formatMessage({
                  defaultMessage: "Work email",
                  id: "tj9Dz3",
                  description: "Work email label",
                })}
              </BoolCheckIcon>
            </div>
            <div className="-mx-6 sm:-mx-9" /*Match lg card padding*/>
              <Separator space="none" orientation="horizontal" decorative />
            </div>
            <div className="mt-6">
              <Button mode="inline">
                {intl.formatMessage({
                  defaultMessage: "Update notification settings",
                  id: "IgRUOu",
                  description: "Button to update your notification settings",
                })}
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </TableOfContents.Section>
  );
};

export default NotificationSettings;
