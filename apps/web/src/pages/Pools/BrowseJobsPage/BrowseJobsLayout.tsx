import { useIntl } from "react-intl";
import { Outlet } from "react-router";
import { tv } from "tailwind-variants";

import { useFeatureFlags } from "@gc-digital-talent/env";
import { navigationMessages } from "@gc-digital-talent/i18n";
import { useTheme } from "@gc-digital-talent/theme";
import { Container, Flourish } from "@gc-digital-talent/ui";

import flourishBottomDark from "~/assets/img/browse_bottom_dark.webp";
import flourishBottomLight from "~/assets/img/browse_bottom_light.webp";
import flourishTopDark from "~/assets/img/browse_top_dark.webp";
import flourishTopLight from "~/assets/img/browse_top_light.webp";
import Hero from "~/components/Hero";
import SEO from "~/components/SEO/SEO";
import useBreadcrumbs from "~/hooks/useBreadcrumbs";
import useRoutes from "~/hooks/useRoutes";

import browseJobsMessages from "./browseJobsMessages";
import ConversionFeatures from "./components/ConversionFeatures/ConversionFeatures";

const flourish = tv({
  base: "absolute z-1 w-[25vw]",
  variants: {
    isTop: {
      true: "top-0 right-0",
      false: "bottom-0 left-0",
    },
  },
});
export const BrowseJobsLayout = () => {
  const intl = useIntl();
  const paths = useRoutes();
  const theme = useTheme();
  const featureFlags = useFeatureFlags();

  const formattedTitle = intl.formatMessage(navigationMessages.browseJobs);
  const formattedSubtitle = intl.formatMessage({
    defaultMessage: "Browse and apply to jobs in the Government of Canada",
    id: "IwVHgf",
    description: "Subtitle for the browse jobs page",
  });

  const crumbs = useBreadcrumbs({
    crumbs: [
      {
        label: formattedTitle,
        url: paths.openOpportunities(),
      },
    ],
  });

  return featureFlags.jobAlerts ? (
    <>
      <SEO title={formattedTitle} description={formattedSubtitle} />
      <Hero
        title={formattedTitle}
        subtitle={formattedSubtitle}
        crumbs={crumbs}
        navTabs={[
          {
            label: intl.formatMessage(browseJobsMessages.openOpportunities),
            url: paths.openOpportunities(),
          },
          {
            label: intl.formatMessage(browseJobsMessages.closedOpportunities),
            url: paths.closedJobs(),
          },
        ]}
      />
      <div className="relative overflow-hidden py-18">
        <img
          alt=""
          src={theme.mode === "dark" ? flourishTopDark : flourishTopLight}
          className={flourish({ isTop: true })}
        />
        <Container className="relative z-2">
          <Outlet />
        </Container>
        <img
          alt=""
          src={theme.mode === "dark" ? flourishBottomDark : flourishBottomLight}
          className={flourish({ isTop: false })}
        />
      </div>
      <ConversionFeatures />
      <Flourish />
    </>
  ) : (
    // each page shows its own deprecated version while the flag is off
    <Outlet />
  );
};

BrowseJobsLayout.displayName = "BrowseJobsLayout";

export default BrowseJobsLayout;
