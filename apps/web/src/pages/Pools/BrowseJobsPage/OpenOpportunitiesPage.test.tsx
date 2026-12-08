import { screen, waitFor, within } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { Provider as GraphqlProvider } from "urql";
import { fromValue } from "wonka";

import { FeatureFlagProvider, getFeatureFlags } from "@gc-digital-talent/env";
import { fakePools } from "@gc-digital-talent/fake-data";
import {
  PoolStatus,
  PublishedPoolsSearchOrderByColumn,
  SortOrder,
  type OpportunitySearchQueryVariables,
} from "@gc-digital-talent/graphql";
import { toast } from "@gc-digital-talent/toast";
import {
  expectNoAccessibilityErrors,
  renderWithProviders,
} from "@gc-digital-talent/vitest-helpers";

import OpenOpportunities from "./OpenOpportunitiesPage";

const pools = fakePools(4).map((pool) => ({
  ...pool,
  closingDate: "2999-01-01 00:00:00",
}));
type MockPool = (typeof pools)[number];

const resultsPage = (
  nodes: MockPool[],
  { hasNextPage = false, endCursor = null as string | null } = {},
) => ({
  edges: nodes.map((node) => ({ node })),
  pageInfo: { hasNextPage, endCursor },
});

interface RenderPageArgs {
  firstPage: ReturnType<typeof resultsPage>;
  totalCount: number;
  // responses for each "Load more" click, in order
  moreResults?: { data?: unknown; error?: unknown }[];
}

function renderPage({
  firstPage,
  totalCount,
  moreResults = [],
}: RenderPageArgs) {
  const executeQuery = vi.fn(
    (_request: { variables: OpportunitySearchQueryVariables }) =>
      fromValue({
        data: { publishedPoolsSearch: { ...firstPage, totalCount } },
      }),
  );
  const query = vi.fn(() => ({
    toPromise: () => Promise.resolve(moreResults.shift() ?? {}),
  }));

  const view = renderWithProviders(
    <FeatureFlagProvider flags={{ ...getFeatureFlags(), jobAlerts: true }}>
      <GraphqlProvider value={{ executeQuery, query }}>
        <OpenOpportunities />
      </GraphqlProvider>
    </FeatureFlagProvider>,
  );

  // variables of the page's latest query
  const lastVariables = () => executeQuery.mock.lastCall?.[0].variables;

  return { ...view, query, lastVariables };
}

const getCards = () => screen.queryAllByRole("link", { name: /^apply to/i });

// the list item that holds the pool's card
const getCardItem = (pool: MockPool) =>
  screen.getAllByRole("listitem").find((item) =>
    within(item)
      .queryByRole("link", { name: /^apply to/i })
      ?.getAttribute("href")
      ?.includes(pool.id),
  );

const loadMore = { name: /load more results/i };

const addKeyword = async (user: UserEvent, keyword: string) => {
  await user.type(
    screen.getByRole("textbox", { name: /search by keyword/i }),
    keyword,
  );
  await user.click(screen.getByRole("button", { name: /add a keyword/i }));
};

describe("OpenOpportunitiesPage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should have no accessibility errors", async () => {
    const { container } = renderPage({
      firstPage: resultsPage(pools.slice(0, 2), { hasNextPage: true }),
      totalCount: 4,
    });
    await expectNoAccessibilityErrors(container);
  });

  it("loads the next page after the last card and moves focus to the first new card", async () => {
    const user = userEvent.setup();
    const { query } = renderPage({
      firstPage: resultsPage(pools.slice(0, 2), {
        hasNextPage: true,
        endCursor: "cursor-1",
      }),
      totalCount: 4,
      moreResults: [
        { data: { publishedPoolsSearch: resultsPage(pools.slice(2, 4)) } },
      ],
    });
    expect(getCards()).toHaveLength(2);

    await user.click(screen.getByRole("button", loadMore));

    expect(query).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ after: "cursor-1" }),
    );
    expect(getCards()).toHaveLength(4);
    expect(getCardItem(pools[2])).toHaveFocus();
    // the last page has no next page
    expect(screen.queryByRole("button", loadMore)).not.toBeInTheDocument();
  });

  it("skips a pool that is already shown when it comes back on a later page", async () => {
    const user = userEvent.setup();
    renderPage({
      firstPage: resultsPage(pools.slice(0, 2), { hasNextPage: true }),
      totalCount: 3,
      moreResults: [
        {
          data: {
            publishedPoolsSearch: resultsPage([pools[1], pools[2]]),
          },
        },
      ],
    });

    await user.click(screen.getByRole("button", loadMore));

    expect(getCards()).toHaveLength(3);
    expect(getCardItem(pools[2])).toHaveFocus();
  });

  it("starts the list over when a filter is added", async () => {
    const user = userEvent.setup();
    const { lastVariables } = renderPage({
      firstPage: resultsPage(pools.slice(0, 2), { hasNextPage: true }),
      totalCount: 4,
      moreResults: [
        {
          data: {
            publishedPoolsSearch: resultsPage(pools.slice(2, 4), {
              hasNextPage: true,
            }),
          },
        },
      ],
    });
    await user.click(screen.getByRole("button", loadMore));
    expect(getCards()).toHaveLength(4);

    await addKeyword(user, "analyst");

    await waitFor(() => expect(getCards()).toHaveLength(2));
    expect(lastVariables()?.where?.keywordSearch).toEqual(["analyst"]);
  });

  it("shows 'open' with no filters and 'matching' once a filter is set", async () => {
    const user = userEvent.setup();
    renderPage({
      firstPage: resultsPage(pools.slice(0, 2)),
      totalCount: 2,
    });
    expect(screen.getByRole("status")).toHaveTextContent(
      "2 open opportunities",
    );

    await addKeyword(user, "analyst");

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "2 matching opportunities",
      ),
    );
  });

  it("requests the deadline order when sorting by deadline", async () => {
    const user = userEvent.setup();
    const { lastVariables } = renderPage({
      firstPage: resultsPage(pools.slice(0, 2)),
      totalCount: 2,
    });

    await user.click(screen.getByRole("button", { name: /deadline/i }));

    expect(lastVariables()?.orderBy).toEqual([
      {
        column: PublishedPoolsSearchOrderByColumn.ClosingDate,
        order: SortOrder.Asc,
      },
    ]);
  });

  it("only asks for open pools", () => {
    const { lastVariables } = renderPage({
      firstPage: resultsPage(pools.slice(0, 2)),
      totalCount: 2,
    });

    expect(lastVariables()?.where?.poolStatuses).toEqual([
      PoolStatus.Published,
    ]);
  });

  it("shows the empty notice and no load more button when nothing matches", () => {
    renderPage({ firstPage: resultsPage([]), totalCount: 0 });

    expect(
      screen.getByText(/there aren’t any active opportunities/i),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", loadMore)).not.toBeInTheDocument();
  });

  it("shows a toast and keeps the cards when loading more fails on the network", async () => {
    const user = userEvent.setup();
    const toastError = vi.spyOn(toast, "error");
    renderPage({
      firstPage: resultsPage(pools.slice(0, 2), { hasNextPage: true }),
      totalCount: 4,
      moreResults: [{ error: { networkError: new Error("offline") } }],
    });

    await user.click(screen.getByRole("button", loadMore));

    expect(toastError).toHaveBeenCalledOnce();
    expect(getCards()).toHaveLength(2);
    expect(screen.getByRole("button", loadMore)).toBeInTheDocument();
  });

  it("leaves GraphQL errors to the client's own toast", async () => {
    const user = userEvent.setup();
    const toastError = vi.spyOn(toast, "error");
    renderPage({
      firstPage: resultsPage(pools.slice(0, 2), { hasNextPage: true }),
      totalCount: 4,
      moreResults: [
        { error: { graphQLErrors: [new Error("The cursor is not valid.")] } },
      ],
    });

    await user.click(screen.getByRole("button", loadMore));

    expect(toastError).not.toHaveBeenCalled();
  });
});
