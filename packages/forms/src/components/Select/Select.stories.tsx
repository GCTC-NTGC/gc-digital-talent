import type { StoryFn } from "@storybook/react-vite";
import uniqueId from "lodash/uniqueId";
import { useIntl } from "react-intl";
import { action } from "storybook/actions";

import { fakeDepartments, fakePools } from "@gc-digital-talent/fake-data";
import { localizedString } from "@gc-digital-talent/i18n";
import { allModes } from "@gc-digital-talent/storybook-helpers";

import type { OptGroup, Option } from "../../types";
import Form from "../BasicForm";
import Submit from "../Submit";
import Select, { type SelectProps } from "./Select";

export default {
  component: Select,
  argTypes: {
    contextToggleHandler: {
      table: {
        disable: true,
      },
    },
  },
};

const Template: StoryFn<SelectProps> = (args) => {
  const intl = useIntl();
  const departments = fakeDepartments();
  const departmentOptions: Option[] = departments.map(({ id, name }) => ({
    value: id,
    label: localizedString(name.localized, { intl, fallback: "" }),
  }));
  return (
    <Form
      onSubmit={action("Submit Form")}
      options={{ defaultValues: { groups: "" } }}
    >
      <Select {...args} options={departmentOptions} />
      <Submit className="mt-6" />
    </Form>
  );
};

const TemplateGroups: StoryFn<SelectProps> = (args) => {
  const intl = useIntl();
  const departments = fakeDepartments();
  const pools = fakePools();
  const groups = [
    {
      id: 1,
      label: {
        __typename: "LocalizedString" as const,
        en: "Things",
        fr: "Choses",
        localized: "Things",
      },
      options: [],
    },
    {
      id: 2,
      label: {
        __typename: "LocalizedString" as const,
        en: "Departments",
        fr: "Ministères",
        localized: "Departments",
      },
      options: departments.map(({ id, name }) => ({
        value: id,
        label: localizedString(name.localized, { intl, fallback: "" }),
      })),
    },
    {
      id: 3,
      label: {
        __typename: "LocalizedString" as const,
        en: "Processes",
        fr: "Processus",
        localized: "Processes",
      },
      options: pools.map(({ id, name }) => ({
        value: id,
        label: localizedString(name?.localized, { intl, fallback: "" }),
      })),
    },
  ];
  const groupOptions: OptGroup[] = groups.map((group) => ({
    value: group.id,
    label: localizedString(group.label.localized, { intl, fallback: "" }),
    options: group.options,
  }));

  return (
    <Form
      onSubmit={action("Submit Form")}
      options={{ defaultValues: { groups: "" } }}
    >
      <Select {...args} options={groupOptions} />
      <Submit className="mt-6" />
    </Form>
  );
};

export const Default = Template.bind({});
Default.args = {
  id: uniqueId(),
  label: "Departments",
  name: "departments",
  nullSelection: "Select an option",
};
Default.parameters = {
  a11y: {
    context: {
      // NOTE: No issue with colour contrast
      exclude: ["select"],
    },
  },
  chromatic: {
    modes: {
      light: allModes.light,
      "light mobile": allModes["light mobile"],
      dark: allModes.dark,
    },
  },
};

export const WithGroups = TemplateGroups.bind({});
WithGroups.args = {
  ...Default.args,
  label: "Groups",
  name: "groups",
};
WithGroups.parameters = {
  a11y: {
    context: {
      // NOTE: No issue with colour contrast
      exclude: ["select"],
    },
  },
};

export const RequiredWithErrorAndContext = Template.bind({});
RequiredWithErrorAndContext.args = {
  ...Default.args,
  context: "We collect the above data for account purposes.",
  rules: { required: "This must be accepted to continue." },
};
