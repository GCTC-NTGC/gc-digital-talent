import CheckIcon from "@heroicons/react/24/solid/CheckIcon";
import type { SubmitHandler } from "react-hook-form";
import { FormProvider, useForm } from "react-hook-form";
import { useIntl } from "react-intl";
import { useMutation } from "urql";

import type { CheckboxOption } from "@gc-digital-talent/forms";
import { Checkbox, Field, Submit } from "@gc-digital-talent/forms";
import type { NotificationFamily } from "@gc-digital-talent/graphql";
import { graphql } from "@gc-digital-talent/graphql";
import { commonMessages, formMessages } from "@gc-digital-talent/i18n";
import { toast } from "@gc-digital-talent/toast";
import { Card, Heading, TableOfContents } from "@gc-digital-talent/ui";

import type { FormValues } from "./types";
import { dataValuesToFormValues, formValuesToData } from "./utils";

interface NotificationChecklistProps {
  id: string;
  name: string;
  legend: string;
  subtitle: string;
  disabled?: boolean;
}

const NotificationChecklist = ({
  id,
  name,
  legend,
  subtitle,
  disabled,
}: NotificationChecklistProps) => {
  const intl = useIntl();

  const notificationOptions: CheckboxOption[] = [
    {
      value: "email",
      label: (
        <span className="xs:sr-only">
          {intl.formatMessage(commonMessages.email)}
        </span>
      ),
    },
    {
      value: "inApp",
      label: (
        <span className="xs:sr-only">
          {intl.formatMessage({
            defaultMessage: "In-app",
            id: "l0aGCz",
            description: "Title for in app notifications",
          })}
        </span>
      ),
    },
  ];

  if (disabled) {
    return (
      <div className="mb-6 grid items-center xs:grid-cols-2">
        <div className="py-1.5">
          <p className="mb-3 font-bold">{legend}</p>
          <p className="text-sm text-gray-600 dark:text-gray-200">{subtitle}</p>
        </div>
        <div className="pr-1 xs:flex xs:flex-row xs:justify-around sm:flex-row">
          {notificationOptions.map(({ value, label }) => {
            const key = `${id}-${value}`;
            return (
              <span key={key} className="flex gap-3 py-1.5 pl-2 xs:pl-0">
                <CheckIcon
                  aria-label={intl.formatMessage({
                    defaultMessage: "System notifications are always enabled.",
                    id: "d5X1iR",
                    description:
                      "Aria label for system notification icons in notification settings.",
                  })}
                  aria-hidden="false"
                  className="size-6 rounded-md border border-gray-500 align-middle text-gray dark:border-gray-300"
                />
                <span className="xs:sr-only">{label}</span>
              </span>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <Field.Wrapper className="mb-6">
      <Field.Fieldset id={id}>
        <Field.Legend required={false} className="sr-only">
          {legend}
        </Field.Legend>
        <div className="grid items-center xs:grid-cols-2">
          <div>
            <p className="mb-3 font-bold">{legend}</p>
            <p className="text-sm text-gray-600 dark:text-gray-200">
              {subtitle}
            </p>
          </div>
          <div className="xs:flex xs:flex-row xs:justify-around sm:flex-row">
            {notificationOptions.map(({ value, label }) => {
              const checkboxId = `${id}-${value}`;
              return (
                <div key={checkboxId} className="flex">
                  <Checkbox
                    id={checkboxId}
                    name={name}
                    label={label}
                    value={value}
                    inCheckList
                  />
                </div>
              );
            })}
          </div>
        </div>
      </Field.Fieldset>
    </Field.Wrapper>
  );
};

interface NotificationSettingsProps {
  id: string;
  enabledEmailNotifications: NotificationFamily[];
  enabledInAppNotifications: NotificationFamily[];
}

const UpdateEnabledNotifications_Mutation = graphql(/* GraphQL */ `
  mutation UpdateEnabledNotifications(
    $enabledEmailNotifications: [NotificationFamily]
    $enabledInAppNotifications: [NotificationFamily]
  ) {
    updateEnabledNotifications(
      enabledEmailNotifications: $enabledEmailNotifications
      enabledInAppNotifications: $enabledInAppNotifications
    ) {
      id
      enabledEmailNotifications
      enabledInAppNotifications
    }
  }
`);

const NotificationSettings = ({
  id,
  enabledEmailNotifications,
  enabledInAppNotifications,
}: NotificationSettingsProps) => {
  const intl = useIntl();
  const [, executeMutation] = useMutation(UpdateEnabledNotifications_Mutation);

  const methods = useForm<FormValues>({
    defaultValues: dataValuesToFormValues({
      enabledEmailNotifications,
      enabledInAppNotifications,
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

  const formFields = [
    {
      id: "systemMessages",
      name: "systemMessages",
      legend: intl.formatMessage({
        defaultMessage: "System messages",
        id: "HBmwNb",
        description: "Title for system messages checklist",
      }),
      subtitle: intl.formatMessage({
        defaultMessage:
          "These notifications are required and include email verification and other important communications.",
        id: "blvpQr",
        description: "Subtitle for system messages checklist",
      }),
      disabled: true,
    },
    {
      id: "applicationUpdates",
      name: "applicationUpdates",
      legend: intl.formatMessage({
        defaultMessage: "Application updates",
        id: "v21LPW",
        description: "Title for application updates checklist",
      }),
      subtitle: intl.formatMessage({
        defaultMessage:
          "Get notified about upcoming application deadlines, status changes, and more.",
        id: "XzyFuo",
        description: "Subtitle for application updates checklist",
      }),
    },
    {
      id: "jobAlerts",
      name: "jobAlerts",
      legend: intl.formatMessage({
        defaultMessage: "Job alerts",
        id: "fRoNIK",
        description: "Title for job alerts checklist",
      }),
      subtitle: intl.formatMessage({
        defaultMessage:
          "Get notified when a new job is posted to the platform.",
        id: "u3CPra",
        description: "Subtitle for job alerts checklist",
      }),
    },
  ];

  return (
    <FormProvider {...methods}>
      <form onSubmit={handleSubmit(handleFormSubmit)}>
        <TableOfContents.Section id={id}>
          <Card>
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
            <div className="mb-6 flex flex-col">
              <div className="hidden gap-3 xs:grid xs:grid-cols-2">
                <div className="col-start-2 grid grid-cols-2 text-center">
                  <p aria-hidden>{intl.formatMessage(commonMessages.email)}</p>
                  <p aria-hidden>
                    {intl.formatMessage({
                      defaultMessage: "In-app",
                      id: "l0aGCz",
                      description: "Title for in app notifications",
                    })}
                  </p>
                </div>
              </div>
              {formFields.map((props) => (
                <NotificationChecklist key={props.id} {...props} />
              ))}
            </div>
            <div className="self-start">
              <Submit text={intl.formatMessage(formMessages.saveChanges)} />
            </div>
          </Card>
        </TableOfContents.Section>
      </form>
    </FormProvider>
  );
};

export default NotificationSettings;
