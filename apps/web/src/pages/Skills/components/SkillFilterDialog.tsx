import { useIntl } from "react-intl";
import { useQuery } from "urql";

import { Combobox, localizedEnumToOptions } from "@gc-digital-talent/forms";
import type { FragmentType, SkillCategory } from "@gc-digital-talent/graphql";
import { getFragment, graphql } from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import { commonMessages, narrowEnumType } from "@gc-digital-talent/i18n";

import type { CommonFilterDialogProps } from "~/components/FilterDialog/FilterDialog";
import FilterDialog from "~/components/FilterDialog/FilterDialog";
import adminMessages from "~/messages/adminMessages";

export const SkillFilterFamily_Fragment = graphql(/* GraphQL */ `
  fragment SkillFilterFamily on SkillFamily {
    key
    name {
      localized
    }
  }
`);

const SkillFilterOptions_Query = graphql(/* GraphQL */ `
  query SkillFilterOptions {
    categories: localizedEnumOptions(enumName: "SkillCategory") {
      ... on LocalizedSkillCategory {
        value
        label {
          localized
        }
      }
    }
  }
`);

export interface FormValues {
  skillFamilies?: string[];
  skillCategories?: SkillCategory[];
}

interface SkillFilterDialogProps extends CommonFilterDialogProps<FormValues> {
  query: FragmentType<typeof SkillFilterFamily_Fragment>[];
  fetching?: boolean;
}

const SkillFilterDialog = ({
  query,
  fetching,
  initialValues,
  resetValues,
  onSubmit,
}: SkillFilterDialogProps) => {
  const intl = useIntl();
  const skillFamilies = getFragment(SkillFilterFamily_Fragment, query);
  const [{ data, fetching: optionsFetching }] = useQuery({
    query: SkillFilterOptions_Query,
  });

  return (
    <FilterDialog<FormValues>
      {...{ onSubmit, resetValues }}
      options={{ defaultValues: initialValues }}
    >
      <div className="grid gap-6">
        <Combobox
          id="skillFamilies"
          name="skillFamilies"
          {...{ fetching }}
          isMulti
          label={intl.formatMessage(adminMessages.skillFamilies)}
          doNotSort
          options={skillFamilies.map(({ key, name }) => ({
            value: key,
            label:
              name?.localized ??
              intl.formatMessage(commonMessages.notAvailable),
          }))}
        />
        <Combobox
          id="skillCategories"
          name="skillCategories"
          isMulti
          fetching={optionsFetching}
          label={intl.formatMessage(adminMessages.category)}
          options={localizedEnumToOptions(
            narrowEnumType(unpackMaybes(data?.categories), "SkillCategory"),
            intl,
          )}
        />
      </div>
    </FilterDialog>
  );
};

export default SkillFilterDialog;
