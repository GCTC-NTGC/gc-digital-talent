import { useIntl } from "react-intl";

import { Combobox, localizedEnumToOptions } from "@gc-digital-talent/forms";
import type { FragmentType, PoolStatus } from "@gc-digital-talent/graphql";
import { getFragment, graphql } from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import { commonMessages, narrowEnumType } from "@gc-digital-talent/i18n";

import type { CommonFilterDialogProps } from "~/components/FilterDialog/FilterDialog";
import FilterDialog from "~/components/FilterDialog/FilterDialog";
import adminMessages from "~/messages/adminMessages";

export interface FormValues {
  statuses: PoolStatus[];
  classifications: string[];
  workStreams: string[];
}

const PoolFilterDialogOptions_Fragment = graphql(/* GraphQL */ `
  fragment PoolFilterDialogOptions on Query {
    classifications {
      group
      level
      groupAndLevel
    }
    statuses: localizedEnumOptions(enumName: "PoolStatus") {
      ... on LocalizedPoolStatus {
        value
        label {
          localized
        }
      }
    }
    workStreams {
      id
      name {
        localized
      }
    }
  }
`);

const PoolFilterDialog = ({
  onSubmit,
  resetValues,
  initialValues,
  optionsQuery,
}: CommonFilterDialogProps<
  FormValues,
  FragmentType<typeof PoolFilterDialogOptions_Fragment>
>) => {
  const intl = useIntl();
  const data = getFragment(PoolFilterDialogOptions_Fragment, optionsQuery);

  return (
    <FilterDialog<FormValues>
      options={{ defaultValues: initialValues }}
      {...{ resetValues, onSubmit }}
    >
      <div className="grid gap-6 xs:grid-cols-2">
        <Combobox
          id="statuses"
          name="statuses"
          isMulti
          label={intl.formatMessage(commonMessages.status)}
          options={localizedEnumToOptions(
            narrowEnumType(unpackMaybes(data?.statuses), "PoolStatus"),
            intl,
          )}
        />
        <Combobox
          id="workStreams"
          name="workStreams"
          isMulti
          label={intl.formatMessage(adminMessages.streams)}
          options={unpackMaybes(data?.workStreams).map((workStream) => ({
            value: workStream.id,
            label:
              workStream.name?.localized ??
              intl.formatMessage(commonMessages.notAvailable),
          }))}
        />
        <Combobox
          id="classifications"
          name="classifications"
          isMulti
          label={intl.formatMessage(adminMessages.classifications)}
          options={unpackMaybes(data?.classifications).map(
            ({ group, level, groupAndLevel }) => ({
              value: `${group}-${level}`,
              label: groupAndLevel,
            }),
          )}
        />
      </div>
    </FilterDialog>
  );
};

export default PoolFilterDialog;
