import { useState } from "react";
import { useIntl } from "react-intl";
import { useSearchParams } from "react-router";
import { useMutation } from "urql";

import { extractValidationMessageKeys } from "@gc-digital-talent/client";
import { graphql } from "@gc-digital-talent/graphql";
import {
  errorMessages,
  tryFindMessageDescriptor,
} from "@gc-digital-talent/i18n";
import { Button, Container, Link, Notice } from "@gc-digital-talent/ui";

import Hero from "~/components/Hero";
import SEO from "~/components/SEO/SEO";
import useBreadcrumbs from "~/hooks/useBreadcrumbs";
import useRoutes from "~/hooks/useRoutes";

const UnsubscribeFromAllEmailNotifications_Mutation = graphql(/* GraphQL */ `
  mutation UnsubscribeFromAllEmailNotifications(
    $userId: UUID!
    $signature: String!
  ) {
    unsubscribeFromAllEmailNotifications(userId: $userId, signature: $signature)
  }
`);

type Status = "idle" | "success" | "error";

export const Component = () => {
  const intl = useIntl();
  const paths = useRoutes();
  const [searchParams] = useSearchParams();
  const userId = searchParams.get("user");
  const signature = searchParams.get("signature");
  const hasParams = !!userId && !!signature;

  const [status, setStatus] = useState<Status>(hasParams ? "idle" : "error");
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [{ fetching }, executeMutation] = useMutation(
    UnsubscribeFromAllEmailNotifications_Mutation,
  );

  const pageTitle = intl.formatMessage({
    defaultMessage: "Unsubscribe from email notifications",
    id: "4wItj1",
    description: "Title for the page that unsubscribes a user from emails",
  });

  const crumbs = useBreadcrumbs({
    crumbs: [{ label: pageTitle, url: paths.unsubscribe() }],
  });

  const handleConfirm = async () => {
    if (!userId || !signature) return;

    const result = await executeMutation({ userId, signature });
    if (result.data?.unsubscribeFromAllEmailNotifications) {
      setStatus("success");
      return;
    }

    const [firstKey] = result.error
      ? extractValidationMessageKeys(result.error)
      : [];
    setErrorKey(firstKey ?? null);
    setStatus("error");
  };

  const errorDescriptor =
    (errorKey ? tryFindMessageDescriptor(errorKey) : null) ??
    (hasParams
      ? errorMessages.unknownErrorRequestErrorTitle
      : tryFindMessageDescriptor("UNSUBSCRIBE_LINK_INVALID"));

  return (
    <>
      <SEO title={pageTitle} />
      <Hero title={pageTitle} crumbs={crumbs} />
      <Container size="sm" className="my-18">
        {status === "idle" && (
          <>
            <p className="mb-6">
              {intl.formatMessage({
                defaultMessage:
                  "Do you want to stop receiving all email notifications? You'll still receive important messages about your account.",
                id: "Qp9u4C",
                description:
                  "Question asking the user to confirm unsubscribing from all email notifications",
              })}
            </p>
            <Button
              color="primary"
              type="button"
              disabled={fetching}
              onClick={handleConfirm}
            >
              {intl.formatMessage({
                defaultMessage: "Confirm",
                id: "OaMYXH",
                description:
                  "Button to confirm unsubscribing from all email notifications",
              })}
            </Button>
          </>
        )}
        {status === "success" && (
          <Notice.Root color="success" mode="card">
            <Notice.Title defaultIcon as="h2">
              {intl.formatMessage({
                defaultMessage:
                  "You've been unsubscribed from all email notifications",
                id: "MRzyV6",
                description:
                  "Title displayed after a user unsubscribes from all email notifications",
              })}
            </Notice.Title>
            <Notice.Content>
              <p>
                {intl.formatMessage({
                  defaultMessage:
                    "You'll still receive important messages about your account.",
                  id: "s0I/PO",
                  description:
                    "Explains that system messages are still sent after unsubscribing",
                })}
              </p>
              <p>
                <Link href={`${paths.accountSettings()}#notification-settings`}>
                  {intl.formatMessage({
                    defaultMessage: "Manage your notification settings",
                    id: "/A+9sZ",
                    description: "Link to the notification settings section",
                  })}
                </Link>
              </p>
            </Notice.Content>
          </Notice.Root>
        )}
        {status === "error" && errorDescriptor && (
          <Notice.Root color="error" mode="card">
            <Notice.Title defaultIcon as="h2">
              {intl.formatMessage(errorDescriptor)}
            </Notice.Title>
          </Notice.Root>
        )}
      </Container>
    </>
  );
};

Component.displayName = "UnsubscribePage";

export default Component;
