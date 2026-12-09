import {
  useIntl,
  type MessageDescriptor,
  type TypedMessageDescriptor,
} from "react-intl";
import { useQuery } from "urql";

import {
  graphql,
  LanguageAbility,
  PoolAreaOfSelection,
  PoolPublishedRange,
  SalaryRange,
  PublishedPoolsSearchOrderByColumn,
  SortOrder,
  type PoolStatus,
  type PublishedPoolsSearchInput,
  type QueryPublishedPoolsSearchOrderByOrderByClause,
} from "@gc-digital-talent/graphql";
import { isEnumValue, isUUID, unpackMaybes } from "@gc-digital-talent/helpers";
import { commonMessages } from "@gc-digital-talent/i18n";
import { Button, Notice, Pending } from "@gc-digital-talent/ui";

import useBrowseJobsSearchParams from "../../useBrowseJobsSearchParams";
import FilterBar from "../FilterBar/FilterBar";
import OpportunityResults from "../OpportunityResults/OpportunityResults";
import ResultsBar from "../ResultsBar/ResultsBar";

const PAGE_SIZE = 20;

const OpportunitySearch_Query = graphql(/* GraphQL */ `
  query OpportunitySearch(
    $where: PublishedPoolsSearchInput
    $first: Int!
    $orderBy: [QueryPublishedPoolsSearchOrderByOrderByClause!]
  ) {
    publishedPoolsSearch(where: $where, first: $first, orderBy: $orderBy) {
      edges {
        node {
          id
          ...JobCard
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
      totalCount
    }

    ...BrowseJobsFilterBarOptions
  }
`);

interface OpportunitySearchProps {
  // the only pool status this search returns
  poolStatus: PoolStatus.Published | PoolStatus.Closed;
  showAlertButtons: boolean;
  resultMessageWithNoFilters: TypedMessageDescriptor<{ resultCount: number }>;
  emptyMessage: MessageDescriptor;
  // order of the "Deadline" sort
  deadlineOrder: SortOrder;
}

const OpportunitySearch = ({
  poolStatus,
  showAlertButtons,
  resultMessageWithNoFilters,
  emptyMessage,
  deadlineOrder,
}: OpportunitySearchProps) => {
  const intl = useIntl();

  const { sortBy, resetAllFilters, getFilterValue, getFilterValues } =
    useBrowseJobsSearchParams();

  const whereVariable: PublishedPoolsSearchInput = {
    keywordSearch: getFilterValues("keywords"),
    eligibility: getFilterValues("applicationEligibilities").filter(
      isEnumValue(PoolAreaOfSelection),
    ),
    departments: getFilterValues("organizations").filter(isUUID),
    classifications: getFilterValues("classifications").filter(isUUID),
    publishedAtRange: getFilterValues("advertisementTimings").filter(
      isEnumValue(PoolPublishedRange),
    ),
    languages: getFilterValues("languageRequirements").filter(
      isEnumValue(LanguageAbility),
    ),
    salaryRange: getFilterValues("minimumSalary").find(
      isEnumValue(SalaryRange),
    ),
    processNumber: getFilterValue("processNumber"),
    poolStatuses: [poolStatus],
  };

  const orderByVariable: Record<
    typeof sortBy,
    QueryPublishedPoolsSearchOrderByOrderByClause
  > = {
    datePosted: {
      column: PublishedPoolsSearchOrderByColumn.PublishedAt,
      order: SortOrder.Desc,
    },
    deadline: {
      column: PublishedPoolsSearchOrderByColumn.ClosingDate,
      order: deadlineOrder,
    },
  };

  const orderBy = [orderByVariable[sortBy]];

  const [{ data, fetching, error }] = useQuery({
    query: OpportunitySearch_Query,
    variables: {
      where: whereVariable,
      first: PAGE_SIZE,
      orderBy,
    },
  });

  const pools = unpackMaybes(data?.publishedPoolsSearch?.edges).map(
    (edge) => edge.node,
  );

  return (
    <Pending fetching={fetching} error={error}>
      {data ? (
        <div className="flex flex-col gap-6 xs:flex-row">
          <FilterBar
            showAlertButtons={showAlertButtons}
            optionsFragment={data}
          />
          <div className="flex w-full flex-col">
            <ResultsBar
              fetching={fetching}
              resultCount={data.publishedPoolsSearch.totalCount}
              resultMessageWithNoFilters={resultMessageWithNoFilters}
            />

            {pools.length ? (
              <OpportunityResults
                // start the list over when the filters or sort change, so cards loaded for the previous search don't stay below the new results
                key={JSON.stringify({ whereVariable, orderBy })}
                firstPage={data.publishedPoolsSearch}
                pageSize={PAGE_SIZE}
                where={whereVariable}
                orderBy={orderBy}
              />
            ) : (
              <Notice.Root mode="card">
                <Notice.Content>
                  {intl.formatMessage(emptyMessage)}
                </Notice.Content>
                <Notice.Actions>
                  {/* the open opportunities page will also have a "Create an alert" button here */}
                  <Button mode="inline" color="black" onClick={resetAllFilters}>
                    {intl.formatMessage({
                      defaultMessage: "Reset all filters",
                      id: "0/jj1v",
                      description: "Button text to reset a filter form",
                    })}
                  </Button>
                </Notice.Actions>
              </Notice.Root>
            )}
          </div>
        </div>
      ) : (
        <p>{intl.formatMessage(commonMessages.notFound)}</p>
      )}
    </Pending>
  );
};

export default OpportunitySearch;
