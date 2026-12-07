import debounce from "lodash/debounce";
import { useMemo, useState } from "react";
import { useFormContext } from "react-hook-form";
import { useQuery } from "urql";

import { Combobox } from "@gc-digital-talent/forms";
import { graphql } from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";

import { getLandClaimAgreements, type FormValues } from "./utils";

export function getLocationName(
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
          value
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
  const { setValue, getValues } = useFormContext<FormValues>();
  const [query, setQuery] = useState<string>("");
  const [{ data, fetching }] = useQuery({
    query: LocationInputSearch_Query,
    variables: {
      where: query,
      first: 100,
      excludeIds,
    },
  });

  // includeIds narrows the search, so the selected locations need their own query
  const [{ data: selectedData }] = useQuery({
    query: LocationInputSearch_Query,
    variables: {
      first: 100,
      includeIds,
    },
    pause: !includeIds?.length,
  });

  const handleDebouncedSearch = debounce((newQuery: string) => {
    setQuery(newQuery);
  }, 300);

  const total = data?.locations.paginatorInfo?.total ?? 0;
  const locations = useMemo(
    () => [
      ...unpackMaybes(selectedData?.locations.data),
      ...unpackMaybes(data?.locations.data),
    ],
    [selectedData, data],
  );

  const options = useMemo(() => {
    const unique = new Map<string, { value: string; label: string }>();
    locations.forEach((location) => {
      const name = getLocationName(
        location.name?.localized,
        location.provinceTerritory?.label.localized,
      );

      if (name) {
        unique.set(location.id, { value: location.id, label: name });
      }
    });

    return [...unique.values()];
  }, [locations]);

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
      onSelectedChange={() => {
        const selected = unpackMaybes([
          getValues("mainOffice"),
          ...(getValues("locations") ?? []),
        ]);
        const selectedLocations = locations.filter((location) =>
          selected.includes(location.id),
        );

        if (selectedLocations.length < selected.length) return;

        setValue(
          "landClaimAgreements",
          getLandClaimAgreements(
            selectedLocations.map(
              (location) => location.provinceTerritory?.value,
            ),
          ),
        );
      }}
    />
  );
};

export default LocationInput;
