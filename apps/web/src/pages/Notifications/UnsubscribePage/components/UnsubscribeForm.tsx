import BellSlashIcon from "@heroicons/react/24/outline/BellSlashIcon";
import type { ReactNode } from "react";
import type { SubmitHandler } from "react-hook-form";
import { FormProvider, useForm } from "react-hook-form";
import { useIntl } from "react-intl";
import type { CombinedError } from "urql";
import { useMutation } from "urql";

import { extractValidationMessageKeys } from "@gc-digital-talent/client";
import { Checklist, Submit } from "@gc-digital-talent/forms";
import type { NotificationFamily } from "@gc-digital-talent/graphql";
import { graphql } from "@gc-digital-talent/graphql";
import {
  commonMessages,
  errorMessages,
  tryFindMessageDescriptor,
} from "@gc-digital-talent/i18n";
import { Card, Heading, Link, Notice } from "@gc-digital-talent/ui";

import useRoutes from "~/hooks/useRoutes";

import useFamilyOptions from "./useFamilyOptions";

const UnsubscribeFromEmailNotifications_Mutation = graphql(/* GraphQL */ `
  mutation UnsubscribeFromEmailNotifications(
    $email: Email!
    $signature: String!
    $families: [NotificationFamily!]!
  ) {
    unsubscribeFromEmailNotifications(
      email: $email
      signature: $signature
      families: $families
    )
  }
`);

interface FormValues {
  families: NotificationFamily[];
}

const errorDescriptorFor = (error: CombinedError) => {
  const [firstKey] = extractValidationMessageKeys(error);
  return (
    (firstKey ? tryFindMessageDescriptor(firstKey) : null) ??
    errorMessages.unknownErrorRequestErrorTitle
  );
};

interface UnsubscribeFormProps {
  title: string;
  email: string;
  signature: string;
  onUnsubscribed: (families: NotificationFamily[]) => void;
}

/** Lets the user pick which notification families to unsubscribe from. */
const UnsubscribeForm = ({
  title,
  email,
  signature,
  onUnsubscribed,
}: UnsubscribeFormProps) => {
  const intl = useIntl();
  const paths = useRoutes();
  const familyOptions = useFamilyOptions();
  const [{ error: mutationError }, executeMutation] = useMutation(
    UnsubscribeFromEmailNotifications_Mutation,
  );
  const methods = useForm<FormValues>({
    defaultValues: { families: [] },
  });

  const notificationsLink = (chunks: ReactNode) => (
    <Link href={`${paths.accountSettings()}#notification-settings`}>
      {chunks}
    </Link>
  );

  const handleSubmit: SubmitHandler<FormValues> = async ({ families }) => {
    const result = await executeMutation({ email, signature, families });
    if (result.data?.unsubscribeFromEmailNotifications) {
      onUnsubscribed(families);
    }
  };

  return (
    <Card space="lg">
      <Heading
        rank="h2"
        color="primary"
        icon={BellSlashIcon}
        center
        className="mt-0 mb-6 font-normal xs:justify-start xs:text-left"
      >
        {title}
      </Heading>
      <FormProvider {...methods}>
        <form onSubmit={methods.handleSubmit(handleSubmit)}>
          <p className="mb-3">
            {intl.formatMessage(
              {
                defaultMessage:
                  "Select the notifications you would like to unsubscribe {email} from.",
                id: "nUIxDE",
                description:
                  "Introduction to the form for choosing email notifications to unsubscribe from",
              },
              { email },
            )}
          </p>
          <p className="mb-6">
            {intl.formatMessage(
              {
                defaultMessage:
                  "<link>Sign in</link> to your account to resubscribe, manage your preferences in more detail, or update settings for other email addresses.",
                id: "bFC9kD",
                description:
                  "Explains how to resubscribe to email notifications or manage other email addresses",
              },
              { link: notificationsLink },
            )}
          </p>
          <Checklist
            idPrefix="families"
            name="families"
            legend={intl.formatMessage({
              defaultMessage: "Unsubscribe options",
              id: "s63iu1",
              description:
                "Legend for the list of email notifications to unsubscribe from",
            })}
            items={familyOptions}
            rules={{
              required: intl.formatMessage({
                defaultMessage:
                  "Choose at least one notification to unsubscribe from.",
                id: "fu7JK0",
                description:
                  "Error when the unsubscribe form is submitted with nothing chosen",
              }),
            }}
          />
          {mutationError && (
            <Notice.Root color="error" className="mt-6">
              <Notice.Title defaultIcon as="h3">
                {intl.formatMessage(errorDescriptorFor(mutationError))}
              </Notice.Title>
              <Notice.Content>
                <p>
                  {intl.formatMessage(
                    {
                      defaultMessage:
                        "Your choices weren’t saved. Please try again, or <link>sign in</link> to your account to update your notification preferences.",
                      id: "nYnvKL",
                      description:
                        "Message displayed when unsubscribing from email notifications fails",
                    },
                    { link: notificationsLink },
                  )}
                </p>
              </Notice.Content>
            </Notice.Root>
          )}
          <Card.Separator className="mt-6 mb-6 sm:mt-9" />
          <div className="flex flex-col items-center gap-6 text-center xs:flex-row xs:text-left">
            <Submit
              text={intl.formatMessage({
                defaultMessage: "Save my choices",
                id: "GWp+W8",
                description:
                  "Button to unsubscribe from the chosen email notifications",
              })}
            />
            <Link color="warning" mode="inline" href={paths.home()}>
              {intl.formatMessage(commonMessages.cancel)}
            </Link>
          </div>
        </form>
      </FormProvider>
    </Card>
  );
};

export default UnsubscribeForm;
