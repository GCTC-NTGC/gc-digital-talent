import { useIntl } from "react-intl";

import { Select, type SelectProps } from "@gc-digital-talent/forms";
import {
  getFragment,
  graphql,
  type FragmentType,
} from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import {
  commonMessages,
  narrowEnumType,
  uiMessages,
} from "@gc-digital-talent/i18n";

const ProvinceOrTerritoryInput_Fragment = graphql(/* GraphQL */ `
  fragment ProvinceOrTerritoryInput on Query {
    provinceTerritories: localizedEnumOptions(enumName: "ProvinceOrTerritory") {
      ... on LocalizedProvinceOrTerritory {
        value
        label {
          localized
        }
      }
    }
  }
`);

interface ProvinceOrTerritoryInputProps extends Omit<
  SelectProps,
  "label" | "options" | "nullSelection"
> {
  query?: FragmentType<typeof ProvinceOrTerritoryInput_Fragment>;
  label?: string;
  nullSelection?: string;
}

const ProvinceOrTerritoryInput = ({
  query,
  label,
  nullSelection,
  ...rest
}: ProvinceOrTerritoryInputProps) => {
  const intl = useIntl();
  const notAvailable = intl.formatMessage(commonMessages.notAvailable);
  const options = getFragment(ProvinceOrTerritoryInput_Fragment, query);

  return (
    <Select
      label={
        label ??
        intl.formatMessage({
          defaultMessage: "Province or territory",
          id: "9z4EOd",
          description: "Label for the province or territory input",
        })
      }
      nullSelection={
        nullSelection ?? intl.formatMessage(uiMessages.nullSelectionOption)
      }
      options={narrowEnumType(
        unpackMaybes(options?.provinceTerritories),
        "ProvinceOrTerritory",
      ).map((provinceOrTerritory) => ({
        value: provinceOrTerritory.value,
        label: provinceOrTerritory.label?.localized ?? notAvailable,
      }))}
      {...rest}
    />
  );
};

export default ProvinceOrTerritoryInput;
