import type { Meta, StoryFn } from "@storybook/react-vite";
import type { JSX } from "react";
import { action } from "storybook/actions";

import {
  FAR_FUTURE_DATE,
  FAR_PAST_DATE,
} from "@gc-digital-talent/date-helpers";
import {
  fakeSkillFamilies,
  fakeClassifications,
  fakeDepartments,
  fakeSkills,
  fakePools,
  toLocalizedEnum,
} from "@gc-digital-talent/fake-data";
import { PoolStatus, makeFragmentData } from "@gc-digital-talent/graphql";

import type { EditPoolFormProps } from "./EditPoolPage";
import { EditPoolForm, EditPool_Fragment } from "./EditPoolPage";

const classifications = fakeClassifications();
const departments = fakeDepartments();
const skills = fakeSkills(100, fakeSkillFamilies(10));
const pool = {
  ...fakePools(1, skills, classifications, departments)[0],
  numberOfPositions: null,
  processIntent: null,
  knownNumberOfPositions: null,
  officePresence: null,
  mainOffice: null,
};

export default {
  component: EditPoolForm,
  args: {
    classifications,
    departments,
    skills,
    onSave: action("onSave"),
    onPublish: action("onPublish"),
    onDelete: action("onDelete"),
    onClose: action("onClose"),
    onExtend: action("onExtend"),
    onArchive: action("onArchive"),
  },
} as Meta;

const TemplateEditPoolForm: StoryFn<EditPoolFormProps> = (
  args: JSX.IntrinsicAttributes & EditPoolFormProps,
) => {
  return <EditPoolForm {...args} />;
};

export const DraftPool = TemplateEditPoolForm.bind({});
DraftPool.args = {
  poolQuery: makeFragmentData(
    {
      ...pool,
      closingDate: FAR_FUTURE_DATE,
      publishedAt: null,
      status: toLocalizedEnum(PoolStatus.Draft, "LocalizedPoolStatus"),
    },
    EditPool_Fragment,
  ),
};

export const PublishedPool = TemplateEditPoolForm.bind({});
PublishedPool.args = {
  poolQuery: makeFragmentData(
    {
      ...pool,
      publishedAt: FAR_PAST_DATE,
      status: toLocalizedEnum(PoolStatus.Published, "LocalizedPoolStatus"),
      closingDate: FAR_FUTURE_DATE,
    },
    EditPool_Fragment,
  ),
};

export const ExpiredPool = TemplateEditPoolForm.bind({});
ExpiredPool.args = {
  poolQuery: makeFragmentData(
    {
      ...pool,
      publishedAt: FAR_PAST_DATE,
      status: toLocalizedEnum(PoolStatus.Closed, "LocalizedPoolStatus"),
      closingDate: FAR_PAST_DATE,
    },
    EditPool_Fragment,
  ),
};

export const JobPosterPolicyCompliance = TemplateEditPoolForm.bind({});
JobPosterPolicyCompliance.args = {
  poolQuery: makeFragmentData(
    {
      ...pool,
      closingDate: FAR_FUTURE_DATE,
      publishedAt: null,
      status: toLocalizedEnum(PoolStatus.Draft, "LocalizedPoolStatus"),
    },
    EditPool_Fragment,
  ),
};
JobPosterPolicyCompliance.parameters = {
  featureFlags: { jobPosterPolicyCompliance: true },
};
