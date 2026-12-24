import { defineMessage } from "react-intl";
import type { IntlShape } from "react-intl";

import type { FragmentType } from "@gc-digital-talent/graphql";
import {
  getFragment,
  graphql,
  ProcessIntent,
} from "@gc-digital-talent/graphql";
import { notEmpty, unpackMaybes } from "@gc-digital-talent/helpers";

import { getLocationName } from "~/utils/poolUtils";

export const JobCardWorkLocation_Fragment = graphql(/* GraphQL */ `
  fragment JobCardWorkLocation on Pool {
    exceedsLocationLimit
    processIntent {
      value
    }
    officePresence {
      label {
        localized
      }
    }
    locations {
      id
      isMainOffice
      name {
        localized
      }
      provinceTerritory {
        label {
          localized
        }
      }
    }
  }
`);

const variousLocations = defineMessage({
  defaultMessage: "Various locations.",
  id: "pEo8FD",
  description:
    "Message for a hiring process with an unspecified or unknown number of office locations",
});

const mainOfficeAndOthers = defineMessage({
  defaultMessage: "{location} and others",
  id: "wG2DJK",
  description: "Label for a job with a main office and further offices",
});

const officePresenceWithLocations = defineMessage({
  defaultMessage: "{presence} - {locations}",
  id: "x8FK9G",
  description:
    "Label combining the office presence and office locations of a job",
});

export const getWorkLocation = (
  intl: IntlShape,
  query: FragmentType<typeof JobCardWorkLocation_Fragment>,
): string => {
  const pool = getFragment(JobCardWorkLocation_Fragment, query);

  const offices = unpackMaybes(pool.locations);
  const mainOffice = offices.find(({ isMainOffice }) => isMainOffice);
  const mainOfficeName = getLocationName(
    mainOffice?.name?.localized,
    mainOffice?.provinceTerritory?.label.localized,
  );
  const hasOtherOffices =
    pool.exceedsLocationLimit ||
    offices.some(({ isMainOffice }) => !isMainOffice);

  const locations =
    pool.processIntent?.value === ProcessIntent.PoolCandidates ||
    !mainOfficeName
      ? intl.formatMessage(variousLocations)
      : hasOtherOffices
        ? intl.formatMessage(mainOfficeAndOthers, { location: mainOfficeName })
        : mainOfficeName;

  const presence = unpackMaybes(pool.officePresence)
    .map(({ label }) => label.localized)
    .filter(notEmpty)
    .join(", ");

  return presence
    ? intl.formatMessage(officePresenceWithLocations, { presence, locations })
    : locations;
};
