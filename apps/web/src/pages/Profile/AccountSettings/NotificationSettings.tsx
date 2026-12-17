import { FormProvider, useForm, type SubmitHandler } from "react-hook-form";
import { useIntl } from "react-intl";
import { useMutation } from "urql";

import { Checklist } from "@gc-digital-talent/forms";
import {
  getFragment,
  graphql,
  NotificationFamily,
  type FragmentType,
} from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import { commonMessages, formMessages } from "@gc-digital-talent/i18n";
import { toast } from "@gc-digital-talent/toast";
import {
  Button,
  CardSeparator,
  TableOfContents,
  ToggleSection,
} from "@gc-digital-talent/ui";

import BoolCheckIcon from "~/components/BoolCheckIcon/BoolCheckIcon";

import accountSettingsMessages from "./accountSettingsMessages";
import type { FormValues } from "./types";
import { dataValuesToFormValues, formValuesToData } from "./utils";

export const NotificationSettings_Fragment = graphql(/** GraphQL */ `
  fragment NotificationSettings on User {
    id
    enabledEmailNotifications
    enabledWorkEmailNotifications
    enabledInAppNotifications
  }
`);

const UpdateEnabledNotifications_Mutation = graphql(/* GraphQL */ `
  mutation UpdateEnabledNotifications(
    $enabledEmailNotifications: [NotificationFamily]
    $enabledInAppNotifications: [NotificationFamily]
    $enabledWorkEmailNotifications: [NotificationFamily]
  ) {
    updateEnabledNotifications(
      enabledEmailNotifications: $enabledEmailNotifications
      enabledInAppNotifications: $enabledInAppNotifications
      enabledWorkEmailNotifications: $enabledWorkEmailNotifications
    ) {
      id
      enabledEmailNotifications
      enabledInAppNotifications
      enabledWorkEmailNotifications
    }
  }
`);

interface NotificationSettingsProps {
  id: string;
  userQuery: FragmentType<typeof NotificationSettings_Fragment>;
}

const NotificationSettings = ({ id, userQuery }: NotificationSettingsProps) => {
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

  const [, executeMutation] = useMutation(UpdateEnabledNotifications_Mutation);

  const methods = useForm<FormValues>({
    defaultValues: dataValuesToFormValues({
      enabledInAppNotifications,
      enabledContactEmailNotifications,
      enabledWorkEmailNotifications,
    }),
  });

  const { handleSubmit, watch } = methods;

  const handleError = () => {
    toast.error(
      intl.formatMessage({
        defaultMessage: "Error: could not update settings",
        id: "EG5WpQ",
        description:
          "Message displayed when an error occurs while updating notification settings.",
      }),
    );
  };

  const handleFormSubmit: SubmitHandler<FormValues> = async (
    values: FormValues,
  ) => {
    const data = formValuesToData(values);
    await executeMutation(data)
      .then((result) => {
        if (result.data?.updateEnabledNotifications) {
          toast.success(
            intl.formatMessage({
              defaultMessage: "Successfully updated settings",
              id: "ennrdC",
              description:
                "Message displayed when applicant updated their notification settings.",
            }),
          );
        } else {
          handleError();
        }
      })
      .catch(() => {
        handleError();
      });
  };

  return (
    <TableOfContents.Section id={id}>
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
          {JSON.stringify(watch())}
          <ToggleSection.InitialContent>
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
                    {intl.formatMessage(accountSettingsMessages.inApp)}
                  </BoolCheckIcon>
                  <BoolCheckIcon value={true}>
                    {intl.formatMessage(accountSettingsMessages.contactEmail)}
                  </BoolCheckIcon>
                  <BoolCheckIcon
                    value={enabledWorkEmailNotifications?.includes(
                      NotificationFamily.SystemMessage,
                    )}
                  >
                    {intl.formatMessage(accountSettingsMessages.workEmail)}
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
                    {intl.formatMessage(accountSettingsMessages.inApp)}
                  </BoolCheckIcon>
                  <BoolCheckIcon
                    value={enabledContactEmailNotifications?.includes(
                      NotificationFamily.ApplicationUpdate,
                    )}
                  >
                    {intl.formatMessage(accountSettingsMessages.contactEmail)}
                  </BoolCheckIcon>
                  <BoolCheckIcon
                    value={enabledWorkEmailNotifications?.includes(
                      NotificationFamily.ApplicationUpdate,
                    )}
                  >
                    {intl.formatMessage(accountSettingsMessages.workEmail)}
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
                    {intl.formatMessage(accountSettingsMessages.inApp)}
                  </BoolCheckIcon>
                  <BoolCheckIcon
                    value={enabledContactEmailNotifications?.includes(
                      NotificationFamily.JobAlert,
                    )}
                  >
                    {intl.formatMessage(accountSettingsMessages.contactEmail)}
                  </BoolCheckIcon>
                  <BoolCheckIcon
                    value={enabledWorkEmailNotifications?.includes(
                      NotificationFamily.JobAlert,
                    )}
                  >
                    {intl.formatMessage(accountSettingsMessages.workEmail)}
                  </BoolCheckIcon>
                </div>
                <CardSeparator />
                <div className="mt-6">
                  <ToggleSection.Trigger>
                    <Button mode="inline">
                      {intl.formatMessage({
                        defaultMessage: "Update notification settings",
                        id: "IgRUOu",
                        description:
                          "Button to update your notification settings",
                      })}
                    </Button>
                  </ToggleSection.Trigger>
                </div>
              </div>
            </div>
          </ToggleSection.InitialContent>
          <ToggleSection.OpenContent>
            <FormProvider {...methods}>
              <form onSubmit={handleSubmit(handleFormSubmit)}>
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
                    <Checklist
                      idPrefix="systemMessages"
                      name="systemMessages"
                      legend={intl.formatMessage({
                        defaultMessage: "System message options",
                        id: "YqWWOZ",
                        description: "Legend for system messages checklist",
                      })}
                      items={[
                        {
                          value: "workEmail",
                          label: intl.formatMessage(
                            accountSettingsMessages.workEmail,
                          ),
                        },
                      ]}
                    />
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
                        description:
                          "Subtitle for application updates checklist",
                      })}
                    </p>
                    <Checklist
                      idPrefix="applicationUpdates"
                      name="applicationUpdates"
                      legend={intl.formatMessage({
                        defaultMessage:
                          "Application update notification options",
                        id: "P3AvmN",
                        description: "Legend for application updates checklist",
                      })}
                      items={[
                        {
                          value: "inApp",
                          label: intl.formatMessage(
                            accountSettingsMessages.inApp,
                          ),
                        },
                        {
                          value: "contactEmail",
                          label: intl.formatMessage(
                            accountSettingsMessages.contactEmail,
                          ),
                        },
                        {
                          value: "workEmail",
                          label: intl.formatMessage(
                            accountSettingsMessages.workEmail,
                          ),
                        },
                      ]}
                    />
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
                    <Checklist
                      idPrefix="jobAlerts"
                      name="jobAlerts"
                      legend={intl.formatMessage({
                        defaultMessage: "Job alert notification options",
                        id: "vBukDO",
                        description: "Legend for job alerts checklist",
                      })}
                      items={[
                        {
                          value: "inApp",
                          label: intl.formatMessage(
                            accountSettingsMessages.inApp,
                          ),
                        },
                        {
                          value: "contactEmail",
                          label: intl.formatMessage(
                            accountSettingsMessages.contactEmail,
                          ),
                        },
                        {
                          value: "workEmail",
                          label: intl.formatMessage(
                            accountSettingsMessages.workEmail,
                          ),
                        },
                      ]}
                    />
                    <CardSeparator />
                    <div className="mt-6 flex flex-row gap-6">
                      <Button type="submit" mode="inline" color="primary">
                        {intl.formatMessage(formMessages.saveChanges)}
                      </Button>
                      <ToggleSection.Trigger>
                        <Button type="button" mode="inline" color="warning">
                          {intl.formatMessage(commonMessages.cancel)}
                        </Button>
                      </ToggleSection.Trigger>
                    </div>
                  </div>
                </div>
              </form>
            </FormProvider>
          </ToggleSection.OpenContent>
        </ToggleSection.Content>
      </ToggleSection.Root>
    </TableOfContents.Section>
  );
};

export default NotificationSettings;
