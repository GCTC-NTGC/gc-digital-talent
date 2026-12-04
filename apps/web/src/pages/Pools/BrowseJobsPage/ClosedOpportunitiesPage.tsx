import ArchiveBoxIcon from "@heroicons/react/24/outline/ArchiveBoxIcon";
import { defineMessage, useIntl } from "react-intl";

import { useFeatureFlags } from "@gc-digital-talent/env";
import { PoolStatus, SortOrder } from "@gc-digital-talent/graphql";
import { Heading } from "@gc-digital-talent/ui";

import browseJobsMessages from "./browseJobsMessages";
import ClosedJobsPageDeprecated from "./ClosedJobsPageDeprecated";
import OpportunitySearch from "./components/OpportunitySearch/OpportunitySearch";

const resultMessageWithNoFilters = defineMessage<{ resultCount: number }>({
  defaultMessage: `{resultCount, plural,
                        =0 {0 closed opportunities}
                        one {# closed opportunity}
                        other {# closed opportunities}
                      }`,
  id: "DFXiaS",
  description: "Number of closed job opportunities found",
});

const emptyMessage = defineMessage({
  defaultMessage:
    "There aren’t any closed job opportunities that match your search criteria.",
  id: "azUmah",
  description: "Null state for closed opportunity search",
});

export const ClosedOpportunitiesPage = () => {
  const intl = useIntl();
  const featureFlags = useFeatureFlags();

  if (!featureFlags.jobAlerts) return <ClosedJobsPageDeprecated />;

  return (
    <>
      <Heading
        rank="h2"
        size="h3"
        icon={ArchiveBoxIcon}
        color="secondary"
        className="mt-0 mb-6 font-normal"
      >
        {intl.formatMessage(browseJobsMessages.closedOpportunities)}
      </Heading>
      <p className="mb-12">
        {intl.formatMessage({
          id: "gXBSoI",
          defaultMessage:
            "Here you can find job opportunities that were posted on the platform but are no longer accepting applications.",
          description: "Description of the closed job section",
        })}
      </p>
      <OpportunitySearch
        poolStatus={PoolStatus.Closed}
        showAlertButtons={false}
        resultMessageWithNoFilters={resultMessageWithNoFilters}
        emptyMessage={emptyMessage}
        // most recently closed first
        deadlineOrder={SortOrder.Desc}
      />
    </>
  );
};

ClosedOpportunitiesPage.displayName = "ClosedOpportunitiesPage";

export default ClosedOpportunitiesPage;
