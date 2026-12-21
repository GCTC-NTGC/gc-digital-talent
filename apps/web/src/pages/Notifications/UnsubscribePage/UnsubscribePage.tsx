import type { ReactNode } from "react";
import { useState } from "react";
import { useIntl } from "react-intl";
import { useSearchParams } from "react-router";

import Hero from "~/components/Hero";
import SEO from "~/components/SEO/SEO";
import useBreadcrumbs from "~/hooks/useBreadcrumbs";
import useRoutes from "~/hooks/useRoutes";

import InvalidLinkNotice from "./components/InvalidLinkNotice";
import type { UnsubscribeResult } from "./components/UnsubscribedNotice";
import UnsubscribedNotice from "./components/UnsubscribedNotice";
import UnsubscribeEmailForm from "./components/UnsubscribeEmailForm";
import UnsubscribeUserForm from "./components/UnsubscribeUserForm";

export const Component = () => {
  const intl = useIntl();
  const paths = useRoutes();
  const [searchParams] = useSearchParams();
  // A link names either a user (covering their contact and work emails) or a single email address.
  const userId = searchParams.get("userId");
  const email = searchParams.get("email");
  const signature = searchParams.get("signature");
  const [result, setResult] = useState<UnsubscribeResult | null>(null);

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
  if (!signature || !(userId || email)) {
    content = <InvalidLinkNotice />;
  } else if (result) {
    content = <UnsubscribedNotice result={result} />;
  } else if (userId) {
    content = (
      <UnsubscribeUserForm
        title={formTitle}
        userId={userId}
        signature={signature}
        onUnsubscribed={setResult}
      />
    );
  } else if (email) {
    content = (
      <UnsubscribeEmailForm
        title={formTitle}
        email={email}
        signature={signature}
        onUnsubscribed={(families) => setResult({ email, families })}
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
