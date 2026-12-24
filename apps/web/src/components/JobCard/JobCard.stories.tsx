import { faker } from "@faker-js/faker";
import type { StoryFn, Meta } from "@storybook/react-vite";
import { parseISO } from "date-fns/parseISO";

import { fakePools } from "@gc-digital-talent/fake-data";
import {
  makeFragmentData,
  PoolAreaOfSelection,
  PoolSelectionLimitation,
  SelectionScope,
} from "@gc-digital-talent/graphql";
import { allModes } from "@gc-digital-talent/storybook-helpers";

import JobCard, { JobCard_Fragment } from "./JobCard";

const fakedPools = fakePools();
const fakedPool = fakedPools[0];

const staticDate = new Date(parseISO(fakedPool.publishedAt));
Date.now = () => Number(staticDate); // set now to be static

const nullPool = {
  ...fakedPool,
  department: null,
  workStream: null,
  closingDate: null,
  name: null,
  classification: null,
  poolSkills: null,
  areaOfSelection: null,
  selectionScope: null,
  selectionLimitations: null,
  atLevel: null,
  isRemote: null,
  location: null,
  language: null,
  publishedAt: null,
  applicantsCount: null,
};

export default {
  component: JobCard,
  args: {
    poolQuery: makeFragmentData(fakedPool, JobCard_Fragment),
  },
  parameters: {
    chromatic: {
      modes: {
        light: allModes.light,
        "light mobile": allModes["light mobile"],
        dark: allModes.dark,
        "dark mobile": allModes["dark mobile"],
      },
    },
    design: {
      type: "figma",
      url: "https://www.figma.com/design/1ibVEEPTPTHbjifAgmcoGW/Browse-jobs--All-users-?node-id=375-1724&m=dev",
    },
  },
} as Meta;

const open = {
  poolQuery: makeFragmentData(
    {
      ...fakedPool,
      areaOfSelection: {
        __typename: "LocalizedPoolAreaOfSelection",
        value: PoolAreaOfSelection.Public,
      },
      selectionLimitations: [],
      selectionScope: null,
      atLevel: false,
    },
    JobCard_Fragment,
  ),
};

const citizen = {
  poolQuery: makeFragmentData(
    {
      ...fakedPool,
      areaOfSelection: {
        __typename: "LocalizedPoolAreaOfSelection",
        value: PoolAreaOfSelection.Public,
      },
      selectionLimitations: [
        {
          __typename: "LocalizedPoolSelectionLimitation",
          value: PoolSelectionLimitation.CanadianCitizens,
        },
      ],
      selectionScope: null,
      atLevel: false,
    },
    JobCard_Fragment,
  ),
};

const employee = {
  poolQuery: makeFragmentData(
    {
      ...fakedPool,
      areaOfSelection: {
        __typename: "LocalizedPoolAreaOfSelection",
        value: PoolAreaOfSelection.Employees,
      },
      selectionLimitations: [],
      selectionScope: null,
      atLevel: false,
    },
    JobCard_Fragment,
  ),
};

const atLevel = {
  poolQuery: makeFragmentData(
    {
      ...fakedPool,
      areaOfSelection: {
        __typename: "LocalizedPoolAreaOfSelection",
        value: PoolAreaOfSelection.Employees,
      },
      selectionLimitations: [
        {
          __typename: "LocalizedPoolSelectionLimitation",
          value: PoolSelectionLimitation.AtLevelOnly,
        },
      ],
      selectionScope: null,
      atLevel: false,
    },
    JobCard_Fragment,
  ),
};

const departmental = {
  poolQuery: makeFragmentData(
    {
      ...fakedPool,
      areaOfSelection: {
        __typename: "LocalizedPoolAreaOfSelection",
        value: PoolAreaOfSelection.Employees,
      },
      selectionLimitations: [
        {
          __typename: "LocalizedPoolSelectionLimitation",
          value: PoolSelectionLimitation.DepartmentalPreference,
        },
      ],
      selectionScope: null,
      atLevel: false,
    },
    JobCard_Fragment,
  ),
};

const all = {
  poolQuery: makeFragmentData(
    {
      ...fakedPool,
      areaOfSelection: {
        __typename: "LocalizedPoolAreaOfSelection",
        value: PoolAreaOfSelection.Employees,
      },
      selectionLimitations: [
        {
          __typename: "LocalizedPoolSelectionLimitation",
          value: PoolSelectionLimitation.AtLevelOnly,
        },
        {
          __typename: "LocalizedPoolSelectionLimitation",
          value: PoolSelectionLimitation.DepartmentalPreference,
        },
      ],
      selectionScope: null,
      atLevel: false,
    },
    JobCard_Fragment,
  ),
};

const scopedExternal = {
  poolQuery: makeFragmentData(
    {
      ...fakedPool,
      areaOfSelection: null,
      selectionLimitations: [],
      selectionScope: {
        __typename: "LocalizedSelectionScope",
        value: SelectionScope.External,
      },
      atLevel: false,
    },
    JobCard_Fragment,
  ),
};

const scopedExternalCitizen = {
  poolQuery: makeFragmentData(
    {
      ...fakedPool,
      areaOfSelection: null,
      selectionLimitations: [
        {
          __typename: "LocalizedPoolSelectionLimitation",
          value: PoolSelectionLimitation.CanadianCitizens,
        },
      ],
      selectionScope: {
        __typename: "LocalizedSelectionScope",
        value: SelectionScope.External,
      },
      atLevel: false,
    },
    JobCard_Fragment,
  ),
};

const scopedInternal = {
  poolQuery: makeFragmentData(
    {
      ...fakedPool,
      areaOfSelection: null,
      selectionLimitations: [],
      selectionScope: {
        __typename: "LocalizedSelectionScope",
        value: SelectionScope.Internal,
      },
      atLevel: false,
    },
    JobCard_Fragment,
  ),
};

const scopedInternalAtLevel = {
  poolQuery: makeFragmentData(
    {
      ...fakedPool,
      areaOfSelection: null,
      selectionLimitations: [],
      selectionScope: {
        __typename: "LocalizedSelectionScope",
        value: SelectionScope.Internal,
      },
      atLevel: true,
    },
    JobCard_Fragment,
  ),
};

const scopedInternalDepartmental = {
  poolQuery: makeFragmentData(
    {
      ...fakedPool,
      areaOfSelection: null,
      selectionLimitations: [
        {
          __typename: "LocalizedPoolSelectionLimitation",
          value: PoolSelectionLimitation.DepartmentalPreference,
        },
      ],
      selectionScope: {
        __typename: "LocalizedSelectionScope",
        value: SelectionScope.Internal,
      },
      atLevel: false,
    },
    JobCard_Fragment,
  ),
};

const scopedInternalAll = {
  poolQuery: makeFragmentData(
    {
      ...fakedPool,
      areaOfSelection: null,
      selectionLimitations: [
        {
          __typename: "LocalizedPoolSelectionLimitation",
          value: PoolSelectionLimitation.DepartmentalPreference,
        },
      ],
      selectionScope: {
        __typename: "LocalizedSelectionScope",
        value: SelectionScope.Internal,
      },
      atLevel: true,
    },
    JobCard_Fragment,
  ),
};

const deadlineApproaching = {
  poolQuery: makeFragmentData(
    {
      ...fakedPool,
      areaOfSelection: {
        __typename: "LocalizedPoolAreaOfSelection",
        value: PoolAreaOfSelection.Employees,
      },
      selectionLimitations: [
        {
          __typename: "LocalizedPoolSelectionLimitation",
          value: PoolSelectionLimitation.AtLevelOnly,
        },
        {
          __typename: "LocalizedPoolSelectionLimitation",
          value: PoolSelectionLimitation.DepartmentalPreference,
        },
      ],
      selectionScope: null,
      atLevel: false,
      closingDate: faker.date
        .soon({ days: 2, refDate: staticDate })
        .toISOString(),
    },
    JobCard_Fragment,
  ),
};

const closed = {
  poolQuery: makeFragmentData(
    {
      ...fakedPool,
      areaOfSelection: {
        __typename: "LocalizedPoolAreaOfSelection",
        value: PoolAreaOfSelection.Employees,
      },
      selectionLimitations: [
        {
          __typename: "LocalizedPoolSelectionLimitation",
          value: PoolSelectionLimitation.AtLevelOnly,
        },
        {
          __typename: "LocalizedPoolSelectionLimitation",
          value: PoolSelectionLimitation.DepartmentalPreference,
        },
      ],
      selectionScope: null,
      atLevel: false,
      closingDate: faker.date.past({ refDate: staticDate }).toISOString(),
    },
    JobCard_Fragment,
  ),
};

const nullCard = {
  poolQuery: makeFragmentData(nullPool, JobCard_Fragment),
};

const longTitleStr = faker.lorem.sentence(30);
const longTitle = {
  poolQuery: makeFragmentData(
    {
      ...fakedPool,
      name: {
        __typename: "LocalizedString",
        localized: `${longTitleStr} LOCALIZED`,
      },
    },
    JobCard_Fragment,
  ),
};

const Template: StoryFn<typeof JobCard> = () => (
  <div className="flex flex-col gap-6">
    <JobCard {...open} />
    <JobCard {...citizen} />
    <JobCard {...employee} />
    <JobCard {...atLevel} />
    <JobCard {...departmental} />
    <JobCard {...all} />
    <JobCard {...scopedExternal} />
    <JobCard {...scopedExternalCitizen} />
    <JobCard {...scopedInternal} />
    <JobCard {...scopedInternalAtLevel} />
    <JobCard {...scopedInternalDepartmental} />
    <JobCard {...scopedInternalAll} />
    <JobCard {...deadlineApproaching} />
    <JobCard {...closed} />
    <JobCard {...longTitle} />
    <JobCard {...nullCard} />
  </div>
);

export const AllCards = Template.bind({});

const WorkLocationTemplate: StoryFn<typeof JobCard> = () => (
  <div className="flex flex-col gap-6">
    {fakedPools.map((pool) => (
      <JobCard
        key={pool.id}
        poolQuery={makeFragmentData(pool, JobCard_Fragment)}
      />
    ))}
  </div>
);

export const WorkLocations = WorkLocationTemplate.bind({});
WorkLocations.parameters = {
  featureFlags: { jobPosterPolicyCompliance: true },
};
