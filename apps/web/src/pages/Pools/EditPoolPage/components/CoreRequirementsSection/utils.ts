import { defineMessage, type MessageDescriptor } from "react-intl";

import {
  OfficePresence,
  type LocalizedString,
  type NumberOfPositions,
  type PoolLanguage,
  type ProcessIntent,
  type SecurityStatus,
  type TerritoryAgreements,
  type UpdatePoolInput,
} from "@gc-digital-talent/graphql";
import { empty } from "@gc-digital-talent/helpers";

export enum LocationOption {
  RemoteOptional = "REMOTE_OPTIONAL",
  SpecificLocation = "SPECIFIC_LOCATION",
}

const getLocationOption = (isRemote: boolean | null | undefined) => {
  if (empty(isRemote) || isRemote) {
    return LocationOption.RemoteOptional;
  }

  return LocationOption.SpecificLocation;
};

export interface FormValues {
  language?: PoolLanguage;
  securityClearance?: SecurityStatus;
  processIntent?: ProcessIntent;
  knownNumberOfPositions?: NumberOfPositions;
  numberOfPositions?: number;
  exceedsLocationLimit?: boolean;
  territoryAgreements?: TerritoryAgreements[];
  officePresence?: OfficePresence[];
  mainOffice?: string;
  locations?: string[];

  // Deprecated fields
  locationOption?: LocationOption;
  specificLocationEn?: LocalizedString["en"];
  specificLocationFr?: LocalizedString["fr"];
}

/**
 * @deprecated Remove with FEATURE_JOB_POSTER_POLICY_COMPLIANCE
 **/
export const dataToFormValuesDeprecated = (
  language: PoolLanguage | null | undefined,
  securityClearance: SecurityStatus | null | undefined,
  isRemote: boolean | null | undefined,
  location: LocalizedString | null | undefined,
): FormValues => ({
  language: language ?? undefined,
  securityClearance: securityClearance ?? undefined,
  locationOption: getLocationOption(isRemote),
  specificLocationEn: location?.en,
  specificLocationFr: location?.fr,
});

export type CoreRequirementsSubmitData = Pick<
  UpdatePoolInput,
  "language" | "location" | "securityClearance" | "isRemote"
>;

export const formValuesToSubmitData = (
  formValues: FormValues,
): CoreRequirementsSubmitData => {
  return {
    language: formValues.language ?? undefined, // can't be set to null, assume not updating if empty
    location:
      formValues.locationOption !== LocationOption.RemoteOptional
        ? {
            en: formValues.specificLocationEn,
            fr: formValues.specificLocationFr,
          }
        : {
            en: null,
            fr: null,
          },
    isRemote: formValues.locationOption === LocationOption.RemoteOptional,
    securityClearance: formValues.securityClearance ?? undefined, // can't be set to null, assume not updating if empty
  };
};

export const officePresenceDescriptions: Record<
  OfficePresence,
  MessageDescriptor
> = {
  [OfficePresence.OnSite]: defineMessage({
    defaultMessage:
      "Successful candidates are required to work on site. Telework is only permitted as an exception with management approval. Successful candidates are required to reside within commutable distance of the designated office location.",
    id: "p3x60O",
    description: "Description of on-site office presence",
  }),
  [OfficePresence.Hybrid]: defineMessage({
    defaultMessage:
      "Successful candidates are expected to work on site in accordance with the Direction on prescribed workplace presence. Those who reside more than 125km away from the designated office location may be required to relocate.",
    id: "1D8PAz",
    description: "Description of hybrid office presence",
  }),
  [OfficePresence.Remote]: defineMessage({
    defaultMessage:
      "As a measure supporting regional inclusion, successful candidates residing in locations more than 125km away from the designated office location may not be required to relocate and may work remotely, pending management approval. Successful candidates who reside within the distance limit may be expected to work on site in accordance with the Direction on prescribed presence in the workplace.",
    id: "RaoSHi",
    description: "Description of remote office presence",
  }),
};
