import type { Ref } from "react";
import { useIntl } from "react-intl";

import {
  getFragment,
  NotificationFamily,
  type FragmentType,
} from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import { commonMessages } from "@gc-digital-talent/i18n";
import {
  Button,
  CardSeparator,
  ScrollToLink,
  ToggleSection,
} from "@gc-digital-talent/ui";

import BoolCheckIcon from "~/components/BoolCheckIcon/BoolCheckIcon";

import accountSettingsMessages from "./accountSettingsMessages";
import { sections } from "./nav";
import { NotificationSettings_Fragment } from "./NotificationSettings";

interface NotificationSettingsDisplayProps {
  userQuery: FragmentType<typeof NotificationSettings_Fragment>;
  triggerRef?: Ref<HTMLButtonElement>;
}

const NotificationSettingsDisplay = ({
  userQuery,
  triggerRef,
}: NotificationSettingsDisplayProps) => {
  const intl = useIntl();

  const user = getFragment(NotificationSettings_Fragment, userQuery);

  const enabledInAppNotifications = unpackMaybes(
    user.enabledInAppNotifications,
  );
  const enabledContactEmailNotifications = unpackMaybes(
    user.enabledEmailNotifications,
  );
  const enabledWorkEmailNotifications = unpackMaybes(
    user.enabledWorkEmailNotifications,
  );

  const showWorkEmailContent = !!user.isWorkEmailVerified;

  const boolCheckLabels = {
    trueLabel: intl.formatMessage({
      defaultMessage: "Selected",
      id: "W9zlhl",
      description: "Label when an item is selected",
    }),
    falseLabel: intl.formatMessage(commonMessages.notSelected),
  };

  return (
    <div className="flex flex-col gap-9">
      <div>
        <p className="font-bold">
          {intl.formatMessage({
            defaultMessage: "System messages",
            id: "HBmwNb",
            description: "Title for system messages checklist",
          })}
        </p>
        <p className="text-gray-600 dark:text-gray-100">
          {showWorkEmailContent
            ? intl.formatMessage({
                defaultMessage:
                  "These notifications are always enabled and include email verification and other important communications. You can choose to also have them sent to a verified work email.",
                id: "O/cRBi",
                description:
                  "Subtitle for system messages checklist with work email",
              })
            : intl.formatMessage({
                defaultMessage:
                  "These notifications are always enabled and include email verification and other important communications.",
                id: "f/Dl7M",
                description:
                  "Subtitle for system messages checklist without work email",
              })}
        </p>
        <div className="mt-3 flex flex-col xs:flex-row xs:gap-6">
          <BoolCheckIcon value={true} {...boolCheckLabels}>
            {intl.formatMessage(accountSettingsMessages.inApp)}
          </BoolCheckIcon>
          <BoolCheckIcon value={true} {...boolCheckLabels}>
            {intl.formatMessage(accountSettingsMessages.contactEmail)}
          </BoolCheckIcon>
          {showWorkEmailContent ? (
            <BoolCheckIcon
              {...boolCheckLabels}
              value={enabledWorkEmailNotifications.includes(
                NotificationFamily.SystemMessage,
              )}
            >
              {intl.formatMessage(accountSettingsMessages.workEmail)}
            </BoolCheckIcon>
          ) : null}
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
        <p className="text-gray-600 dark:text-gray-100">
          {intl.formatMessage({
            defaultMessage:
              "These notifications include updates to applications you’ve started or submitted.",
            id: "rahjfN",
            description: "Subtitle for application updates checklist",
          })}
        </p>
        <div className="mt-3 flex flex-col xs:flex-row xs:gap-6">
          <BoolCheckIcon
            {...boolCheckLabels}
            value={enabledInAppNotifications.includes(
              NotificationFamily.ApplicationUpdate,
            )}
          >
            {intl.formatMessage(accountSettingsMessages.inApp)}
          </BoolCheckIcon>
          <BoolCheckIcon
            {...boolCheckLabels}
            value={enabledContactEmailNotifications.includes(
              NotificationFamily.ApplicationUpdate,
            )}
          >
            {intl.formatMessage(accountSettingsMessages.contactEmail)}
          </BoolCheckIcon>
          {showWorkEmailContent ? (
            <BoolCheckIcon
              {...boolCheckLabels}
              value={enabledWorkEmailNotifications.includes(
                NotificationFamily.ApplicationUpdate,
              )}
            >
              {intl.formatMessage(accountSettingsMessages.workEmail)}
            </BoolCheckIcon>
          ) : null}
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
        <p className="text-gray-600 dark:text-gray-100">
          {intl.formatMessage(
            {
              defaultMessage:
                "These notifications are sent based on job alerts you’ve created. You can pause or delete job alerts in the <link>job alerts section</link>.",
              id: "7k74PH",
              description: "Subtitle for job alerts checklist",
            },
            {
              link: (chunks) => (
                <ScrollToLink to={sections.manageJobAlerts.id}>
                  {chunks}
                </ScrollToLink>
              ),
            },
          )}
        </p>
        <div className="mt-3 mb-9 flex flex-col xs:flex-row xs:gap-6">
          <BoolCheckIcon
            {...boolCheckLabels}
            value={enabledInAppNotifications.includes(
              NotificationFamily.JobAlert,
            )}
          >
            {intl.formatMessage(accountSettingsMessages.inApp)}
          </BoolCheckIcon>
          <BoolCheckIcon
            {...boolCheckLabels}
            value={enabledContactEmailNotifications.includes(
              NotificationFamily.JobAlert,
            )}
          >
            {intl.formatMessage(accountSettingsMessages.contactEmail)}
          </BoolCheckIcon>
          {showWorkEmailContent ? (
            <BoolCheckIcon
              {...boolCheckLabels}
              value={enabledWorkEmailNotifications.includes(
                NotificationFamily.JobAlert,
              )}
            >
              {intl.formatMessage(accountSettingsMessages.workEmail)}
            </BoolCheckIcon>
          ) : null}
        </div>
        <CardSeparator />
        <div className="mt-6">
          <ToggleSection.Trigger ref={triggerRef}>
            <Button mode="inline">
              {intl.formatMessage({
                defaultMessage: "Update notification settings",
                id: "IgRUOu",
                description: "Button to update your notification settings",
              })}
            </Button>
          </ToggleSection.Trigger>
        </div>
      </div>
    </div>
  );
};

export default NotificationSettingsDisplay;
