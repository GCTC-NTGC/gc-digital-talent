import RocketLaunchIcon from "@heroicons/react/24/outline/RocketLaunchIcon";
import { defineMessage, useIntl } from "react-intl";

import { useFeatureFlags } from "@gc-digital-talent/env";
import { PoolStatus, SortOrder } from "@gc-digital-talent/graphql";
import { Heading } from "@gc-digital-talent/ui";

import browseJobsMessages from "./browseJobsMessages";
import OpportunitySearch from "./components/OpportunitySearch/OpportunitySearch";
import OpenJobsPageDeprecated from "./OpenJobsPageDeprecated";

// features in progress
const featureManageAlertButtons = true;

const resultMessageWithNoFilters = defineMessage({
  defaultMessage: `{resultCount, plural,
                        =0 {0 open opportunities}
                        one {# open opportunity}
                        other {# open opportunities}
                      }`,
  id: "Efy/VY",
  description: "Number of open job opportunities found",
});

const emptyMessage = defineMessage({
  defaultMessage:
    "There aren’t any active opportunities that match your search criteria. You can try a different set of filters, or you can save the current ones as an alert, which will notify you through email when a matching job is posted.",
  id: "yBV0YH",
  description: "Null state for opportunity search",
});

export const OpenOpportunitiesPage = () => {
  const intl = useIntl();
  const featureFlags = useFeatureFlags();

  if (!featureFlags.jobAlerts) return <OpenJobsPageDeprecated />;

  return (
    <>
      <Heading
        rank="h2"
        size="h3"
        icon={RocketLaunchIcon}
        color="primary"
        className="mt-0 mb-6 font-normal"
      >
        {intl.formatMessage(browseJobsMessages.openOpportunities)}
      </Heading>
      <p className="mb-3">
        {intl.formatMessage({
          id: "C7sYnb",
          defaultMessage:
            "This platform allows you to apply to recruitment processes that make it easy for hiring managers to find you. This page offers you a snapshot of our open recruitment processes. Come back and check this page often!",
          description:
            "Description of how the application process works, paragraph one",
        })}
      </p>
      <p className="mb-12">
        {intl.formatMessage({
          id: "vNFHWp",
          defaultMessage:
            "Your application to a process will be reviewed by our team and if it's a match, you will be invited to an assessment. Once accepted, managers can contact you about job opportunities.",
          description:
            "Description of how the application process works, paragraph two",
        })}
      </p>
      <OpportunitySearch
        poolStatus={PoolStatus.Published}
        showAlertButtons={featureManageAlertButtons}
        resultMessageWithNoFilters={resultMessageWithNoFilters}
        emptyMessage={emptyMessage}
        deadlineOrder={SortOrder.Asc}
      />
    </>
  );
};

OpenOpportunitiesPage.displayName = "OpenOpportunitiesPage";

export default OpenOpportunitiesPage;
