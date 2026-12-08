import { faker } from "@faker-js/faker/locale/en";
import type { Meta, StoryObj } from "@storybook/react-vite";

import {
  fakeClassifications,
  fakeDepartments,
  fakeLocalizedEnum,
  fakePools,
} from "@gc-digital-talent/fake-data";
import {
  LanguageAbility,
  PoolAreaOfSelection,
  PoolPublishedRange,
  SalaryRange,
} from "@gc-digital-talent/graphql";
import {
  CHROMATIC_VIEWPORTS,
  MockGraphqlDecorator,
} from "@gc-digital-talent/storybook-helpers";

import OpenOpportunities from "./OpenOpportunitiesPage";

faker.seed(0);

const departments = fakeDepartments();
const classifications = fakeClassifications();

const filterOptions = {
  poolAreaOfSelectionEnums: fakeLocalizedEnum(
    PoolAreaOfSelection,
    "LocalizedPoolAreaOfSelection",
  ),
  departments,
  classifications,
  poolPublishedRangeEnums: fakeLocalizedEnum(
    PoolPublishedRange,
    "LocalizedPoolPublishedRange",
  ),
  languageAbilityEnums: fakeLocalizedEnum(
    LanguageAbility,
    "LocalizedLanguageAbility",
  ),
  salaryRangeEnums: fakeLocalizedEnum(SalaryRange, "LocalizedSalaryRange"),
};

// fixed dates, so the cards don't change between snapshots
const mockPools = fakePools(5).map((pool) => ({
  ...pool,
  publishedAt: "2026-01-15 12:00:00",
  closingDate: "2999-01-15 12:00:00",
}));

const meta = {
  component: OpenOpportunities,
  decorators: [MockGraphqlDecorator],
  parameters: {
    featureFlags: { jobAlerts: true },
    apiResponsesConfig: {
      latency: {
        min: 0,
        max: 0,
      },
    },
  },
} satisfies Meta<typeof OpenOpportunities>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  parameters: {
    chromatic: { viewports: CHROMATIC_VIEWPORTS },
    apiResponses: {
      OpportunitySearch: {
        data: {
          ...filterOptions,
          publishedPoolsSearch: {
            edges: mockPools.map((pool) => ({ node: pool })),
            pageInfo: { hasNextPage: true, endCursor: "cursor" },
            totalCount: 25,
          },
        },
      },
    },
  },
};

const activeFilters = new URLSearchParams([
  ["keywords", "Data analyst"],
  ["applicationEligibilities", PoolAreaOfSelection.Public],
  ["classifications", classifications[0].id],
  ["minimumSalary", SalaryRange.Between_60000_79999],
  ["languageRequirements", LanguageAbility.Bilingual],
  ["organizations", departments[0].id],
]);

export const NoResultsWithFilters: Story = {
  parameters: {
    defaultPath: {
      path: "/*",
      initialEntries: [`/en/jobs?${activeFilters.toString()}`],
    },
    apiResponses: {
      OpportunitySearch: {
        data: {
          ...filterOptions,
          publishedPoolsSearch: {
            edges: [],
            pageInfo: { hasNextPage: false, endCursor: null },
            totalCount: 0,
          },
        },
      },
    },
  },
};
