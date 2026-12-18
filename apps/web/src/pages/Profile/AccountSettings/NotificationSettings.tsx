import { useIntl } from "react-intl";

import { graphql, type FragmentType } from "@gc-digital-talent/graphql";
import { TableOfContents, ToggleSection } from "@gc-digital-talent/ui";

import { sections } from "./AccountSettingsPage";
import NotificationSettingsDisplay from "./NotificationSettingsDisplay";
import NotificationSettingsForm from "./NotificationSettingsForm";

export const NotificationSettings_Fragment = graphql(/** GraphQL */ `
  fragment NotificationSettings on User {
    id
    isWorkEmailVerified
    enabledEmailNotifications
    enabledWorkEmailNotifications
    enabledInAppNotifications
  }
`);

interface NotificationSettingsProps {
  userQuery: FragmentType<typeof NotificationSettings_Fragment>;
}

const NotificationSettings = ({ userQuery }: NotificationSettingsProps) => {
  const intl = useIntl();
  return (
    <TableOfContents.Section id={sections.notificationSettings.id}>
      <ToggleSection.Root>
        <ToggleSection.Content>
          <ToggleSection.Header rank="h3" size="h6" className="mb-3">
            {intl.formatMessage({
              defaultMessage: "Notification settings",
              id: "mZ1C/0",
              description: "Title for the notification settings.",
            })}
          </ToggleSection.Header>
          <p className="mb-9">
            {intl.formatMessage({
              defaultMessage:
                "You choose when and how you receive notifications. In-app notifications appear in the notification pane located in the main menu.",
              id: "Z2N5/S",
              description: "Subtitle for notification settings section",
            })}
          </p>
          <ToggleSection.InitialContent>
            <NotificationSettingsDisplay userQuery={userQuery} />
          </ToggleSection.InitialContent>
          <ToggleSection.OpenContent>
            <NotificationSettingsForm userQuery={userQuery} />
          </ToggleSection.OpenContent>
        </ToggleSection.Content>
      </ToggleSection.Root>
    </TableOfContents.Section>
  );
};

export default NotificationSettings;
