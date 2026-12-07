import debounce from "lodash/debounce";
import { useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { useQuery } from "urql";

import { Combobox } from "@gc-digital-talent/forms";
import { graphql } from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import { commonMessages } from "@gc-digital-talent/i18n";

function getLocationName(
  city?: string | null,
  provinceTerritory?: string | null,
): string | null {
  if (city && provinceTerritory) {
    return `${city}, ${provinceTerritory}`;
  }

  if (city) {
    return city;
  }

  if (provinceTerritory) {
    return provinceTerritory;
  }

  return null;
}

const LocationInputSearch_Query = graphql(/* GraphQL */ `
  query LocationInputSearch(
    $where: String
    $includeIds: [UUID!]
    $excludeIds: [UUID!]
    $first: Int!
  ) {
    locations(
      whereGeneralSearch: $where
      includeIds: $includeIds
      excludeIds: $excludeIds
      first: $first
    ) {
      data {
        id
        name {
          localized
        }
        provinceTerritory {
          label {
            localized
          }
        }
      }
      paginatorInfo {
        total
      }
    }
  }
`);

interface LocationInputProps {
  id: string;
  label: string;
  isMulti?: boolean;
  excludeIds?: string[];
  includeIds?: string[];
}

const LocationInput = ({
  id,
  label,
  isMulti,
  includeIds,
  excludeIds,
}: LocationInputProps) => {
  const intl = useIntl();
  const [query, setQuery] = useState<string>("");
  const [{ data, fetching }] = useQuery({
    query: LocationInputSearch_Query,
    variables: {
      where: query,
      first: 100,
      includeIds: !query && includeIds ? includeIds : undefined,
      excludeIds: excludeIds ? excludeIds : undefined,
    },
  });

  const handleDebouncedSearch = debounce((newQuery: string) => {
    setQuery(newQuery);
  }, 300);

  const total = data?.locations.paginatorInfo?.total ?? 0;
  const locations = unpackMaybes(data?.locations.data);

  const options = useMemo(() => {
    return locations
      .filter(
        (location) =>
          !!location.name?.localized ||
          !!location.provinceTerritory?.label.localized,
      )
      .map((location) => ({
        value: location.id,
        label:
          getLocationName(
            location.name?.localized,
            location.provinceTerritory?.label.localized,
          ) ?? intl.formatMessage(commonMessages.notAvailable),
      }));
  }, [locations, intl]);

  return (
    <Combobox
      id={id}
      name={id}
      label={label}
      isMulti={isMulti}
      options={options}
      total={total}
      isExternalSearch
      fetching={fetching}
      onSearch={handleDebouncedSearch}
    />
  );
};

export default LocationInput;
