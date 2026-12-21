import type { ReactNode } from "react";
import { useState } from "react";
import { useIntl } from "react-intl";
import { useSearchParams } from "react-router";

import Hero from "~/components/Hero";
import SEO from "~/components/SEO/SEO";
import useBreadcrumbs from "~/hooks/useBreadcrumbs";
import useRoutes from "~/hooks/useRoutes";

import InvalidLinkNotice from "./components/InvalidLinkNotice";
import UnsubscribedNotice from "./components/UnsubscribedNotice";
import type { UserUnsubscribeChoices } from "./components/UnsubscribeUserForm";
import UnsubscribeUserForm from "./components/UnsubscribeUserForm";

export const Component = () => {
  const intl = useIntl();
  const paths = useRoutes();
  const [searchParams] = useSearchParams();
  const userId = searchParams.get("userId");
  const signature = searchParams.get("signature");
  const firstName = searchParams.get("firstname");
  // The API serializes booleans as "1" or "0"
  const hasWorkEmail = ["1", "true"].includes(
    searchParams.get("hasWorkEmail") ?? "",
  );
  const [result, setResult] = useState<UserUnsubscribeChoices | null>(null);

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

  let content: ReactNode;
  if (!userId || !signature) {
    content = <InvalidLinkNotice />;
  } else if (result) {
    content = <UnsubscribedNotice result={result} />;
  } else {
    content = (
      <UnsubscribeUserForm
        title={formTitle}
        userId={userId}
        signature={signature}
        firstName={firstName}
        hasWorkEmail={hasWorkEmail}
        onUnsubscribed={setResult}
      />
    );
  }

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
        <div className="mb-18">{content}</div>
      </Hero>
    </>
  );
};

Component.displayName = "UnsubscribePage";

export default Component;
