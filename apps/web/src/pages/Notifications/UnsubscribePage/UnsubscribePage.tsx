import BellSlashIcon from "@heroicons/react/24/outline/BellSlashIcon";
import type { ReactNode } from "react";
import { useState } from "react";
import type { SubmitHandler } from "react-hook-form";
import { FormProvider, useForm } from "react-hook-form";
import { useIntl } from "react-intl";
import { useSearchParams } from "react-router";
import type { CombinedError } from "urql";
import { useMutation } from "urql";

import { extractValidationMessageKeys } from "@gc-digital-talent/client";
import type { CheckboxOption } from "@gc-digital-talent/forms";
import { Checklist, Submit } from "@gc-digital-talent/forms";
import { graphql, NotificationFamily } from "@gc-digital-talent/graphql";
import {
  commonMessages,
  errorMessages,
  tryFindMessageDescriptor,
} from "@gc-digital-talent/i18n";
import { Card, Heading, Link, Notice } from "@gc-digital-talent/ui";

import Hero from "~/components/Hero";
import SEO from "~/components/SEO/SEO";
import useBreadcrumbs from "~/hooks/useBreadcrumbs";
import useRoutes from "~/hooks/useRoutes";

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

const errorDescriptorFor = (error?: CombinedError) => {
  const [firstKey] = error ? extractValidationMessageKeys(error) : [];
  return (
    (firstKey ? tryFindMessageDescriptor(firstKey) : null) ??
    errorMessages.unknownErrorRequestErrorTitle
  );
};

export const Component = () => {
  const intl = useIntl();
  const paths = useRoutes();
  const [searchParams] = useSearchParams();
  const email = searchParams.get("email") ?? "";
  const signature = searchParams.get("signature") ?? "";
  const hasParams = !!email && !!signature;

  const notificationsLink = (chunks: ReactNode) => (
    <Link href={`${paths.accountSettings()}#notification-settings`}>
      {chunks}
    </Link>
  );

  const [{ error: mutationError }, executeMutation] = useMutation(
    UnsubscribeFromEmailNotifications_Mutation,
  );
  const [unsubscribedFamilies, setUnsubscribedFamilies] = useState<
    NotificationFamily[] | null
  >(null);

  const methods = useForm<FormValues>({
    defaultValues: { families: [] },
  });

  const pageTitle = intl.formatMessage({
    defaultMessage: "Unsubscribe",
    id: "ILqPPZ",
    description: "Title for the page that unsubscribes a user from emails",
  });

  const formTitle = intl.formatMessage({
    defaultMessage: "Unsubscribe from email notifications",
    id: "wwwawk",
    description: "Title for the form that unsubscribes a user from emails",
  });

  const crumbs = useBreadcrumbs({
    crumbs: [{ label: pageTitle, url: paths.unsubscribe() }],
  });

  // Only work email can have system messages turned off; contact email always gets them.
  const familyOptions = [
    {
      value: NotificationFamily.SystemMessage,
      label: intl.formatMessage({
        defaultMessage: "System messages",
        id: "HBmwNb",
        description: "Title for system messages checklist",
      }),
    },
    {
      value: NotificationFamily.ApplicationUpdate,
      label: intl.formatMessage({
        defaultMessage: "Application updates",
        id: "v21LPW",
        description: "Title for application updates checklist",
      }),
    },
    {
      value: NotificationFamily.JobAlert,
      label: intl.formatMessage({
        defaultMessage: "Job alerts",
        id: "fRoNIK",
        description: "Title for job alerts checklist",
      }),
    },
  ] satisfies CheckboxOption[];

  const handleSubmit: SubmitHandler<FormValues> = async ({ families }) => {
    const result = await executeMutation({ email, signature, families });
    if (result.data?.unsubscribeFromEmailNotifications) {
      setUnsubscribedFamilies(families);
    }
  };

  const renderContent = () => {
    if (!hasParams) {
      return (
        // Big top margin so that the small card covers the hero fold
        <Notice.Root color="error" mode="card" className="mt-18">
          <Notice.Title defaultIcon as="h2">
            {intl.formatMessage(
              tryFindMessageDescriptor("UNSUBSCRIBE_LINK_INVALID") ??
                errorMessages.unknownErrorRequestErrorTitle,
            )}
          </Notice.Title>
        </Notice.Root>
      );
    }

    if (unsubscribedFamilies) {
      const familyList = intl.formatList(
        familyOptions
          .filter((option) => unsubscribedFamilies.includes(option.value))
          .map((option) => option.label.toLocaleLowerCase(intl.locale)),
        { type: "conjunction" },
      );
      return (
        // Big top margin so that the small card covers the hero fold
        <Notice.Root color="success" mode="card" className="mt-18">
          <Notice.Title defaultIcon as="h2">
            {intl.formatMessage({
              defaultMessage: "You’ve successfully unsubscribed",
              id: "HPfJ1g",
              description:
                "Title displayed after a user unsubscribes from email notifications",
            })}
          </Notice.Title>
          <Notice.Content>
            <p>
              {intl.formatMessage(
                {
                  defaultMessage:
                    "You have unsubscribed {email} from {families}. You can resubscribe at any time by signing in to your account and updating your notification preferences.",
                  id: "3S+esd",
                  description:
                    "Message displayed after a user unsubscribes from email notifications",
                },
                { email, families: familyList },
              )}
            </p>
          </Notice.Content>
        </Notice.Root>
      );
    }

    return (
      <Card space="lg">
        <Heading
          rank="h2"
          color="primary"
          icon={BellSlashIcon}
          center
          className="mt-0 mb-6 font-normal xs:justify-start xs:text-left"
        >
          {formTitle}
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
                {
                  link: notificationsLink,
                },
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
                      {
                        link: notificationsLink,
                      },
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

  return (
    <>
      <SEO title={pageTitle} />
      <Hero
        title={pageTitle}
        subtitle={formTitle}
        crumbs={crumbs}
        centered
        overlap
      >
        {/*
          One of:
          - error notice: link is missing the email or signature
          - success notice: unsubscribe mutation succeeded
          - unsubscribe form (shows an inline error notice if the mutation fails)
        */}
        <div className="mb-18">{renderContent()}</div>
      </Hero>
    </>
  );
};

Component.displayName = "UnsubscribePage";

export default Component;
