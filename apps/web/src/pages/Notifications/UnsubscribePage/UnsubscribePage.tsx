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
      workEmail
      enabledWorkEmailNotifications
    }
  }
`);

const UnsubscribeFromEmailNotifications_Mutation = graphql(/* GraphQL */ `
  mutation UnsubscribeFromEmailNotifications(
    $userId: UUID!
    $signature: String!
    $emailFamilies: [NotificationFamily!]
    $workEmailFamilies: [NotificationFamily!]
  ) {
    unsubscribeFromEmailNotifications(
      userId: $userId
      signature: $signature
      emailFamilies: $emailFamilies
      workEmailFamilies: $workEmailFamilies
    ) {
      email
      enabledEmailNotifications
      workEmail
      enabledWorkEmailNotifications
    }
  }
`);

interface FormValues {
  emailFamilies: NotificationFamily[];
  workEmailFamilies: NotificationFamily[];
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

  const methods = useForm<FormValues>({
    defaultValues: { emailFamilies: [], workEmailFamilies: [] },
  });

  const pageTitle = intl.formatMessage({
    defaultMessage: "Unsubscribe from email notifications",
    id: "4wItj1",
    description: "Title for the page that unsubscribes a user from emails",
  });

  const crumbs = useBreadcrumbs({
    crumbs: [{ label: pageTitle, url: paths.unsubscribe() }],
  });

  const familyOptions: Record<NotificationFamily, CheckboxOption> = {
    // Only work email can have system messages turned off; contact email always gets them.
    [NotificationFamily.SystemMessage]: {
      value: NotificationFamily.SystemMessage,
      label: intl.formatMessage({
        defaultMessage: "System messages",
        id: "HBmwNb",
        description: "Title for system messages checklist",
      }),
      contentBelow: (
        <p className="text-sm text-gray-600 dark:text-gray-200">
          {intl.formatMessage({
            defaultMessage:
              "Important messages about your account. These are always sent to your contact email.",
            id: "3ijJoh",
            description:
              "Subtitle for unsubscribing a work email from system messages",
          })}
        </p>
      ),
    },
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
  const emailItems = (subscriptions?.enabledEmailNotifications ?? [])
    .filter((family) => family !== NotificationFamily.SystemMessage)
    .map((family) => familyOptions[family]);
  const workEmailItems = (
    subscriptions?.enabledWorkEmailNotifications ?? []
  ).map((family) => familyOptions[family]);

  const checklists = [
    {
      name: "emailFamilies",
      address: subscriptions?.email,
      items: emailItems,
    },
    {
      name: "workEmailFamilies",
      address: subscriptions?.workEmail,
      items: workEmailItems,
    },
  ].filter(({ address, items }) => !!address && items.length > 0);

  // At least one box, across both addresses, must be checked.
  const atLeastOneChosen = () => {
    const { emailFamilies, workEmailFamilies } = methods.getValues();
    return (
      emailFamilies.length + workEmailFamilies.length > 0 ||
      intl.formatMessage({
        defaultMessage: "Choose at least one notification to unsubscribe from.",
        id: "fu7JK0",
        description:
          "Error when the unsubscribe form is submitted with nothing chosen",
      })
    );
  };

  const handleSubmit: SubmitHandler<FormValues> = async ({
    emailFamilies,
    workEmailFamilies,
  }) => {
    const result = await executeMutation({
      userId,
      signature,
      emailFamilies,
      workEmailFamilies,
    });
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
        {checklists.length > 0 ? (
          <FormProvider {...methods}>
            <form onSubmit={methods.handleSubmit(handleSubmit)}>
              <p className="mb-6">
                {intl.formatMessage({
                  defaultMessage:
                    "Choose the email notifications you no longer want to receive.",
                  id: "HrFCQt",
                  description:
                    "Introduction to the form for choosing email notifications to unsubscribe from",
                })}
              </p>
              <div className="flex flex-col gap-6">
                {checklists.map(({ name, address, items }) => (
                  <Checklist
                    key={name}
                    idPrefix={name}
                    name={name}
                    legend={intl.formatMessage(
                      {
                        defaultMessage: "Sent to <strong>{email}</strong>",
                        id: "c55rz1",
                        description:
                          "Legend for the email notifications sent to one email address that the user can unsubscribe from",
                      },
                      {
                        email: address,
                        strong: (chunks) => <strong>{chunks}</strong>,
                      },
                    )}
                    items={items}
                    rules={{
                      validate: atLeastOneChosen,
                      // Re-check every list, so checking a box in one clears the error on the others.
                      deps: checklists.map((checklist) => checklist.name),
                    }}
                  />
                ))}
              </div>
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
