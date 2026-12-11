import { faker } from "@faker-js/faker/locale/en";
import type { Meta, StoryFn } from "@storybook/react-vite";

import {
  getStaticSkills,
  fakeClassifications,
  fakePools,
  fakeLocalizedEnum,
  fakeWorkStreams,
} from "@gc-digital-talent/fake-data";
import type { ApplicantFilterInput } from "@gc-digital-talent/graphql";
import {
  FlexibleWorkLocation,
  LanguageAbility,
  PoolSkillType,
  WorkRegion,
} from "@gc-digital-talent/graphql";
import { setInSessionStorage } from "@gc-digital-talent/storage";
import {
  GLOBAL_A11Y_EXCLUDES,
  MockGraphqlDecorator,
} from "@gc-digital-talent/storybook-helpers";

import { TALENT_REQUEST_STATE_KEY } from "~/constants/storageKeys";

import { SearchForm } from "./SearchForm";

faker.seed(0);

const mockPools = fakePools(10);
// Mirror the `poolSkills(type: ESSENTIAL)` argument in SearchResultCard_Pool
const poolResponse = fakePools(3).map((pool) => ({
  ...pool,
  poolSkills: pool.poolSkills?.filter(
    (poolSkill) =>
      String(poolSkill?.type?.value) === String(PoolSkillType.Essential),
  ),
}));
const mockClassifications = fakeClassifications();
const mockWorkStreams = fakeWorkStreams();
const skills = getStaticSkills();

export default {
  component: SearchForm,
  decorators: [MockGraphqlDecorator],
  args: {
    pools: mockPools,
    classifications: mockClassifications,
    workStreams: mockWorkStreams,
  },
} as Meta<typeof SearchForm>;

const SearchRequestOptions = {
  data: {
    languageAbilities: fakeLocalizedEnum(
      LanguageAbility,
      "LocalizedLanguageAbility",
    ),
    workRegions: fakeLocalizedEnum(WorkRegion, "LocalizedWorkRegion"),
    flexibleWorkLocations: fakeLocalizedEnum(
      FlexibleWorkLocation,
      "LocalizedFlexibleWorkLocation",
    ),
  },
};

const Template: StoryFn<typeof SearchForm> = (args) => <SearchForm {...args} />;

// Result cards only show once a filter is added, so seed one through the stored request state
const requestStateLoader = (applicantFilter?: ApplicantFilterInput) => {
  return () => {
    setInSessionStorage(TALENT_REQUEST_STATE_KEY, {
      applicantFilter: applicantFilter ?? {},
    });
  };
};

export const Default = Template.bind({});
Default.loaders = [requestStateLoader()];
Default.parameters = {
  apiResponses: {
    SearchRequestOptions,
    SkillPickerDialog: {
      data: {
        skills,
      },
    },
  },
  a11y: {
    context: {
      exclude: [
        // NOTE: There are no colour contrast issues here
        ...GLOBAL_A11Y_EXCLUDES,
        "select",
        "h3#results",
        'a[href="/en/skills"]',
      ],
    },
  },
};

export const WithResults = Template.bind({});
WithResults.loaders = [
  requestStateLoader({ locationPreferences: [WorkRegion.Ontario] }),
];
WithResults.parameters = {
  apiResponsesConfig: {
    latency: {
      min: 0,
      max: 0,
    },
  },
  apiResponses: {
    CountTalentRequestMatches: {
      data: {
        countTalentRequestMatches: faker.number.int({ max: 50 }),
        countTalentRequestMatchesByPool: poolResponse.map((pool) => ({
          pool,
          count: faker.number.int({ max: 10 }),
        })),
        countTalentRequestMatchesByCommunity: [],
      },
    },
    SearchRequestOptions,
  },
};
