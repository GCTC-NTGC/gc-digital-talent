import type { ReactNode } from "react";
import { useState } from "react";
import { useIntl } from "react-intl";
import { useSearchParams } from "react-router";

import type { NotificationFamily } from "@gc-digital-talent/graphql";

import Hero from "~/components/Hero";
import SEO from "~/components/SEO/SEO";
import useBreadcrumbs from "~/hooks/useBreadcrumbs";
import useRoutes from "~/hooks/useRoutes";

import InvalidLinkNotice from "./components/InvalidLinkNotice";
import UnsubscribedNotice from "./components/UnsubscribedNotice";
import UnsubscribeForm from "./components/UnsubscribeForm";

export const Component = () => {
  const intl = useIntl();
  const paths = useRoutes();
  const [searchParams] = useSearchParams();
  const email = searchParams.get("email");
  const signature = searchParams.get("signature");
  const [unsubscribedFamilies, setUnsubscribedFamilies] = useState<
    NotificationFamily[] | null
  >(null);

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
  if (!email || !signature) {
    content = <InvalidLinkNotice />;
  } else if (unsubscribedFamilies) {
    content = (
      <UnsubscribedNotice email={email} families={unsubscribedFamilies} />
    );
  } else {
    content = (
      <UnsubscribeForm
        title={formTitle}
        email={email}
        signature={signature}
        onUnsubscribed={setUnsubscribedFamilies}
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
