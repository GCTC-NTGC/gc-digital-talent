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

const UnsubscribeUserFromEmailNotifications_Mutation = graphql(/* GraphQL */ `
  mutation UnsubscribeUserFromEmailNotifications(
    $userId: UUID!
    $signature: String!
    $contactEmailFamilies: [NotificationFamily!]
    $workEmailFamilies: [NotificationFamily!]
  ) {
    unsubscribeUserFromEmailNotifications(
      userId: $userId
      signature: $signature
      contactEmailFamilies: $contactEmailFamilies
      workEmailFamilies: $workEmailFamilies
    )
  }
`);

const errorDescriptorFor = (error: CombinedError) => {
  const [firstKey] = extractValidationMessageKeys(error);
  return (
    (firstKey ? tryFindMessageDescriptor(firstKey) : null) ??
    errorMessages.unknownErrorRequestErrorTitle
  );
};

export interface UserUnsubscribeChoices {
  contactEmailFamilies: NotificationFamily[];
  workEmailFamilies: NotificationFamily[];
}

interface UnsubscribeUserFormProps {
  title: string;
  userId: string;
  signature: string;
  firstName?: string | null;
  hasWorkEmail?: boolean;
  onUnsubscribed: (choices: UserUnsubscribeChoices) => void;
}

/** Lets a user pick which notification families to unsubscribe their contact and work emails from. */
const UnsubscribeUserForm = ({
  title,
  userId,
  signature,
  firstName,
  hasWorkEmail = false,
  onUnsubscribed,
}: UnsubscribeUserFormProps) => {
  const intl = useIntl();
  const paths = useRoutes();
  const notificationsLink = (chunks: ReactNode) => (
    <Link href={`${paths.accountSettings()}#notification-settings`}>
      {chunks}
    </Link>
  );
  const contactEmailFamilyOptions = useFamilyOptions("contact");
  const workEmailFamilyOptions = useFamilyOptions("work");
  const [{ error: mutationError }, executeMutation] = useMutation(
    UnsubscribeUserFromEmailNotifications_Mutation,
  );
  const methods = useForm<UserUnsubscribeChoices>({
    defaultValues: { contactEmailFamilies: [], workEmailFamilies: [] },
  });

  // Either list may be empty, but not both.
  const somethingChosen = () => {
    const { contactEmailFamilies, workEmailFamilies } = methods.getValues();
    return (
      contactEmailFamilies.length + workEmailFamilies.length > 0 ||
      intl.formatMessage({
        defaultMessage: "Choose at least one notification to unsubscribe from.",
        id: "fu7JK0",
        description:
          "Error when the unsubscribe form is submitted with nothing chosen",
      })
    );
  };

  const handleSubmit: SubmitHandler<UserUnsubscribeChoices> = async (
    choices,
  ) => {
    const result = await executeMutation({ userId, signature, ...choices });
    if (result.data?.unsubscribeUserFromEmailNotifications) {
      onUnsubscribed(choices);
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
            {firstName && (
              <>
                {intl.formatMessage(
                  {
                    defaultMessage: "Hi {firstName}.",
                    id: "rr6+ji",
                    description:
                      "Greeting to the user at the start of the form for choosing email notifications to unsubscribe from",
                  },
                  { firstName },
                )}{" "}
              </>
            )}
            {intl.formatMessage({
              defaultMessage:
                "Select the notifications you would like to unsubscribe from.",
              id: "wStYEm",
              description:
                "Introduction to the form for choosing email notifications to unsubscribe from",
            })}
          </p>
          <p className="mb-6">
            {intl.formatMessage(
              {
                defaultMessage:
                  "<link>Sign in</link> to your account to resubscribe or manage your preferences in more detail.",
                id: "ux8mjz",
                description:
                  "Explains how to resubscribe to email notifications on the form for both contact and work email",
              },
              { link: notificationsLink },
            )}
          </p>
          <div className="flex flex-col gap-6">
            <Checklist
              idPrefix="contactEmailFamilies"
              name="contactEmailFamilies"
              legend={intl.formatMessage({
                defaultMessage: "Contact email options",
                id: "cGxQRp",
                description:
                  "Legend for the list of contact email notifications to unsubscribe from",
              })}
              items={contactEmailFamilyOptions}
              rules={{ validate: somethingChosen, deps: ["workEmailFamilies"] }}
            />
            {hasWorkEmail && (
              <Checklist
                idPrefix="workEmailFamilies"
                name="workEmailFamilies"
                legend={intl.formatMessage({
                  defaultMessage: "Work email options",
                  id: "xLpPay",
                  description:
                    "Legend for the list of work email notifications to unsubscribe from",
                })}
                items={workEmailFamilyOptions}
                rules={{
                  validate: somethingChosen,
                  deps: ["contactEmailFamilies"],
                }}
              />
            )}
          </div>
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
                defaultMessage: "Unsubscribe",
                id: "nMjcQS",
                description: "Button to unsubscribe a user from emails",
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

export default UnsubscribeUserForm;
