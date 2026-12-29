import { defineMessage } from "react-intl";
import type { IntlShape, MessageDescriptor } from "react-intl";

import type { FragmentType } from "@gc-digital-talent/graphql";
import {
  getFragment,
  graphql,
  OfficePresence,
  ProcessIntent,
} from "@gc-digital-talent/graphql";
import { notEmpty, unpackMaybes } from "@gc-digital-talent/helpers";
import { UNICODE_CHAR } from "@gc-digital-talent/ui";

import { getLocationName } from "~/utils/poolUtils";

export const JobCardWorkLocation_Fragment = graphql(/* GraphQL */ `
  fragment JobCardWorkLocation on Pool {
    exceedsLocationLimit
    processIntent {
      value
    }
    officePresence {
      value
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
  defaultMessage: "Various locations",
  id: "8voJUk",
  description:
    "Message for a hiring process with an unspecified or unknown number of office locations",
});

const mainOfficeAndOthers = defineMessage({
  defaultMessage: "{location}, and others",
  id: "qWudzd",
  description: "Label for a job with a main office and further offices",
});

const officePresenceLabels: Record<OfficePresence, MessageDescriptor> = {
  [OfficePresence.OnSite]: defineMessage({
    defaultMessage: "Onsite",
    id: "cfe5dN",
    description: "Label for a job requiring full on-site presence",
  }),
  [OfficePresence.Hybrid]: defineMessage({
    defaultMessage: "Hybrid",
    id: "GAna/T",
    description: "Label for a job with hybrid office presence",
  }),
  [OfficePresence.Remote]: defineMessage({
    defaultMessage: "Remote",
    id: "/yWZCX",
    description: "Label for a job permitting remote work",
  }),
};

export const getWorkLocation = (
  intl: IntlShape,
  query: FragmentType<typeof JobCardWorkLocation_Fragment>,
): string | null => {
  const pool = getFragment(JobCardWorkLocation_Fragment, query);

  const offices = unpackMaybes(pool.locations);
  const officePresence = unpackMaybes(pool.officePresence);

  if (!offices.length && !officePresence.length && !pool.processIntent?.value) {
    return null;
  }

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

  const presence = officePresence
    .map(({ value }) => officePresenceLabels[value])
    .filter(notEmpty)
    .map((label) => intl.formatMessage(label))
    .join(", ");

  return presence
    ? `${presence} ${UNICODE_CHAR.BULLET} ${locations}`
    : locations;
};
