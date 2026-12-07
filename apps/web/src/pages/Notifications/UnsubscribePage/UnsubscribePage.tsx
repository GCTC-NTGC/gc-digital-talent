import { useState } from "react";
import type { SubmitHandler } from "react-hook-form";
import { FormProvider, useForm } from "react-hook-form";
import { useIntl } from "react-intl";
import { useSearchParams } from "react-router";
import type { CombinedError } from "urql";
import { useMutation, useQuery } from "urql";

import { extractValidationMessageKeys } from "@gc-digital-talent/client";
import type { CheckboxOption } from "@gc-digital-talent/forms";
import { Checklist, Submit } from "@gc-digital-talent/forms";
import { graphql, NotificationFamily } from "@gc-digital-talent/graphql";
import {
  errorMessages,
  tryFindMessageDescriptor,
} from "@gc-digital-talent/i18n";
import { Container, Link, Loading, Notice } from "@gc-digital-talent/ui";

import Hero from "~/components/Hero";
import SEO from "~/components/SEO/SEO";
import useBreadcrumbs from "~/hooks/useBreadcrumbs";
import useRoutes from "~/hooks/useRoutes";

const EmailNotificationSubscriptions_Query = graphql(/* GraphQL */ `
  query EmailNotificationSubscriptions($userId: UUID!, $signature: String!) {
    emailNotificationSubscriptions(userId: $userId, signature: $signature) {
      email
      enabledEmailNotifications
    }
  }
`);

const UnsubscribeFromEmailNotifications_Mutation = graphql(/* GraphQL */ `
  mutation UnsubscribeFromEmailNotifications(
    $userId: UUID!
    $signature: String!
    $families: [NotificationFamily!]!
  ) {
    unsubscribeFromEmailNotifications(
      userId: $userId
      signature: $signature
      families: $families
    ) {
      email
      enabledEmailNotifications
    }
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
  const userId = searchParams.get("user") ?? "";
  const signature = searchParams.get("signature") ?? "";
  const hasParams = !!userId && !!signature;

  const [{ data, fetching, error }] = useQuery({
    query: EmailNotificationSubscriptions_Query,
    variables: { userId, signature },
    pause: !hasParams,
  });
  const [{ error: mutationError }, executeMutation] = useMutation(
    UnsubscribeFromEmailNotifications_Mutation,
  );
  const [unsubscribed, setUnsubscribed] = useState(false);

  const methods = useForm<FormValues>({ defaultValues: { families: [] } });

  const pageTitle = intl.formatMessage({
    defaultMessage: "Unsubscribe from email notifications",
    id: "4wItj1",
    description: "Title for the page that unsubscribes a user from emails",
  });

  const crumbs = useBreadcrumbs({
    crumbs: [{ label: pageTitle, url: paths.unsubscribe() }],
  });

  const familyOptions: Partial<Record<NotificationFamily, CheckboxOption>> = {
    [NotificationFamily.ApplicationUpdate]: {
      value: NotificationFamily.ApplicationUpdate,
      label: intl.formatMessage({
        defaultMessage: "Application updates",
        id: "v21LPW",
        description: "Title for application updates checklist",
      }),
      contentBelow: (
        <p className="text-sm text-gray-600 dark:text-gray-200">
          {intl.formatMessage({
            defaultMessage:
              "Get notified about upcoming application deadlines, status changes, and more.",
            id: "XzyFuo",
            description: "Subtitle for application updates checklist",
          })}
        </p>
      ),
    },
    [NotificationFamily.JobAlert]: {
      value: NotificationFamily.JobAlert,
      label: intl.formatMessage({
        defaultMessage: "Job alerts",
        id: "fRoNIK",
        description: "Title for job alerts checklist",
      }),
      contentBelow: (
        <p className="text-sm text-gray-600 dark:text-gray-200">
          {intl.formatMessage({
            defaultMessage:
              "Get notified when a new job is posted to the platform.",
            id: "u3CPra",
            description: "Subtitle for job alerts checklist",
          })}
        </p>
      ),
    },
  };

  const subscriptions = data?.emailNotificationSubscriptions;
  const items = (subscriptions?.enabledEmailNotifications ?? [])
    .map((family) => familyOptions[family])
    .filter((option): option is CheckboxOption => !!option);

  const handleSubmit: SubmitHandler<FormValues> = async ({ families }) => {
    const result = await executeMutation({ userId, signature, families });
    if (result.data?.unsubscribeFromEmailNotifications) {
      setUnsubscribed(true);
    }
  };

  const settingsLink = (
    <Link href={`${paths.accountSettings()}#notification-settings`}>
      {intl.formatMessage({
        defaultMessage: "Manage your notification settings",
        id: "/A+9sZ",
        description: "Link to the notification settings section",
      })}
    </Link>
  );

  const systemMessagesNote = intl.formatMessage({
    defaultMessage:
      "You'll still receive important messages about your account.",
    id: "s0I/PO",
    description:
      "Explains that system messages are still sent after unsubscribing",
  });

  const renderContent = () => {
    if (!hasParams) {
      return (
        <Notice.Root color="error" mode="card">
          <Notice.Title defaultIcon as="h2">
            {intl.formatMessage(
              tryFindMessageDescriptor("UNSUBSCRIBE_LINK_INVALID") ??
                errorMessages.unknownErrorRequestErrorTitle,
            )}
          </Notice.Title>
        </Notice.Root>
      );
    }

    if (fetching) {
      return <Loading inline />;
    }

    if (error || !subscriptions) {
      return (
        <Notice.Root color="error" mode="card">
          <Notice.Title defaultIcon as="h2">
            {intl.formatMessage(errorDescriptorFor(error))}
          </Notice.Title>
        </Notice.Root>
      );
    }

    if (unsubscribed) {
      return (
        <Notice.Root color="success" mode="card">
          <Notice.Title defaultIcon as="h2">
            {intl.formatMessage({
              defaultMessage: "You've been unsubscribed",
              id: "44iZnl",
              description:
                "Title displayed after a user unsubscribes from email notifications",
            })}
          </Notice.Title>
          <Notice.Content>
            <p>{systemMessagesNote}</p>
            <p>{settingsLink}</p>
          </Notice.Content>
        </Notice.Root>
      );
    }

    return (
      <>
        <p className="mb-6">
          {intl.formatMessage(
            {
              defaultMessage:
                "Choose the email notifications you no longer want to receive at <strong>{email}</strong>.",
              id: "ULwUhm",
              description:
                "Introduction to the form for choosing email notifications to unsubscribe from",
            },
            {
              email: subscriptions.email,
              strong: (chunks) => <strong>{chunks}</strong>,
            },
          )}
        </p>
        {items.length > 0 ? (
          <FormProvider {...methods}>
            <form onSubmit={methods.handleSubmit(handleSubmit)}>
              <Checklist
                idPrefix="families"
                name="families"
                legend={intl.formatMessage({
                  defaultMessage: "Unsubscribe from",
                  id: "W1Ykxa",
                  description:
                    "Legend for the list of email notification families to unsubscribe from",
                })}
                items={items}
                rules={{ required: intl.formatMessage(errorMessages.required) }}
              />
              <p className="my-6 text-sm text-gray-600 dark:text-gray-200">
                {systemMessagesNote}
              </p>
              {mutationError && (
                <Notice.Root color="error" mode="card" className="mb-6">
                  <Notice.Title defaultIcon as="h2">
                    {intl.formatMessage(errorDescriptorFor(mutationError))}
                  </Notice.Title>
                </Notice.Root>
              )}
              <Submit
                text={intl.formatMessage({
                  defaultMessage: "Unsubscribe",
                  id: "lY+rmU",
                  description:
                    "Button to unsubscribe from the chosen email notifications",
                })}
              />
            </form>
          </FormProvider>
        ) : (
          <Notice.Root color="gray" mode="card">
            <Notice.Content>
              <p>
                {intl.formatMessage({
                  defaultMessage:
                    "You aren't subscribed to any optional email notifications.",
                  id: "K3f+4H",
                  description:
                    "Message when a user opens an unsubscribe link but has no optional email notifications turned on",
                })}
              </p>
              <p>{settingsLink}</p>
            </Notice.Content>
          </Notice.Root>
        )}
      </>
    );
  };

  return (
    <>
      <SEO title={pageTitle} />
      <Hero title={pageTitle} crumbs={crumbs} />
      <Container size="sm" className="my-18">
        {renderContent()}
      </Container>
    </>
  );
};

Component.displayName = "UnsubscribePage";

export default Component;
