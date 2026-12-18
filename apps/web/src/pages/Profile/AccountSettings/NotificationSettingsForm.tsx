import { FormProvider, useForm, type SubmitHandler } from "react-hook-form";
import { useIntl } from "react-intl";
import { useMutation } from "urql";

import { Checklist } from "@gc-digital-talent/forms";
import {
  getFragment,
  graphql,
  type FragmentType,
} from "@gc-digital-talent/graphql";
import { notEmpty, unpackMaybes } from "@gc-digital-talent/helpers";
import { commonMessages, formMessages } from "@gc-digital-talent/i18n";
import { toast } from "@gc-digital-talent/toast";
import {
  Button,
  CardSeparator,
  ScrollToLink,
  useToggleSectionContext,
} from "@gc-digital-talent/ui";

import accountSettingsMessages from "./accountSettingsMessages";
import { sections } from "./AccountSettingsPage";
import { NotificationSettings_Fragment } from "./NotificationSettings";
import type { FormValues } from "./types";
import { dataValuesToFormValues, formValuesToData } from "./utils";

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

interface NotificationSettingsFormProps {
  userQuery: FragmentType<typeof NotificationSettings_Fragment>;
}

const NotificationSettingsForm = ({
  userQuery,
}: NotificationSettingsFormProps) => {
  const intl = useIntl();
  const toggleSectionContext = useToggleSectionContext();
  const closeToggleSection = () => toggleSectionContext?.onOpenChange?.(false);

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

  const [, executeMutation] = useMutation(UpdateEnabledNotifications_Mutation);

  const methods = useForm<FormValues>({
    defaultValues: dataValuesToFormValues({
      enabledInAppNotifications,
      enabledContactEmailNotifications,
      enabledWorkEmailNotifications,
    }),
  });

  const { handleSubmit } = methods;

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
    const data = formValuesToData(values, showWorkEmailContent);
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
          closeToggleSection();
        } else {
          handleError();
        }
      })
      .catch(() => {
        handleError();
      });
  };

  return (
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
            {showWorkEmailContent ? (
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
                className="mt-3"
              />
            ) : null}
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
            <Checklist
              idPrefix="applicationUpdates"
              name="applicationUpdates"
              legend={intl.formatMessage({
                defaultMessage: "Application update notification options",
                id: "P3AvmN",
                description: "Legend for application updates checklist",
              })}
              items={[
                {
                  value: "inApp",
                  label: intl.formatMessage(accountSettingsMessages.inApp),
                },
                {
                  value: "contactEmail",
                  label: intl.formatMessage(
                    accountSettingsMessages.contactEmail,
                  ),
                },
                showWorkEmailContent
                  ? {
                      value: "workEmail",
                      label: intl.formatMessage(
                        accountSettingsMessages.workEmail,
                      ),
                    }
                  : null,
              ].filter(notEmpty)}
              className="mt-3"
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
                  label: intl.formatMessage(accountSettingsMessages.inApp),
                },
                {
                  value: "contactEmail",
                  label: intl.formatMessage(
                    accountSettingsMessages.contactEmail,
                  ),
                },
                showWorkEmailContent
                  ? {
                      value: "workEmail",
                      label: intl.formatMessage(
                        accountSettingsMessages.workEmail,
                      ),
                    }
                  : null,
              ].filter(notEmpty)}
              className="mt-3"
            />
            <CardSeparator />
            <div className="mt-6 flex flex-row gap-6">
              <Button type="submit" mode="inline" color="primary">
                {intl.formatMessage(formMessages.saveChanges)}
              </Button>
              <Button
                type="button"
                mode="inline"
                color="warning"
                onClick={closeToggleSection}
              >
                {intl.formatMessage(commonMessages.cancel)}
              </Button>
            </div>
          </div>
        </div>
      </form>
    </FormProvider>
  );
};

export default NotificationSettingsForm;
