import { defineMessage, type MessageDescriptor } from "react-intl";

import {
  LandClaimAgreements,
  NumberOfPositions,
  OfficePresence,
  ProcessIntent,
  ProvinceOrTerritory,
  type LocalizedString,
  type PoolLanguage,
  type SecurityStatus,
  type UpdatePoolInput,
  type UpdateProcessCoreRequirementsInput,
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
  landClaimAgreements?: LandClaimAgreements[];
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

/**
 * The conditional fields only appear for processes that hire into positions
 */
export const hasConditionalRequirements = (
  processIntent: ProcessIntent | null | undefined,
): boolean => !!processIntent && processIntent !== ProcessIntent.PoolCandidates;

export const isNumberOfPositionsKnown = (
  processIntent: ProcessIntent | null | undefined,
  knownNumberOfPositions: NumberOfPositions | null | undefined,
): boolean =>
  processIntent === ProcessIntent.SpecificPositions ||
  (processIntent === ProcessIntent.Anticipatory &&
    knownNumberOfPositions === NumberOfPositions.Specified);

/**
 * A location in Nunavut or the Yukon makes the process subject to the
 * matching land claim agreement
 */
const landClaimAgreementByTerritory: Partial<
  Record<ProvinceOrTerritory, LandClaimAgreements>
> = {
  [ProvinceOrTerritory.Nunavut]: LandClaimAgreements.Nunavut,
  [ProvinceOrTerritory.Yukon]: LandClaimAgreements.Yukon,
};

export const getLandClaimAgreements = (
  provincesTerritories: (ProvinceOrTerritory | null | undefined)[],
): LandClaimAgreements[] =>
  [LandClaimAgreements.Nunavut, LandClaimAgreements.Yukon].filter((agreement) =>
    provincesTerritories.some(
      (provinceTerritory) =>
        !!provinceTerritory &&
        landClaimAgreementByTerritory[provinceTerritory] === agreement,
    ),
  );

export const landClaimAgreementNotices: Record<
  LandClaimAgreements,
  MessageDescriptor
> = {
  [LandClaimAgreements.Nunavut]: defineMessage({
    defaultMessage:
      "This process is subject to the Nunavut territory agreement.",
    id: "nxfqoG",
    description:
      "Notice that a process is subject to the Nunavut territory agreement",
  }),
  [LandClaimAgreements.Yukon]: defineMessage({
    defaultMessage: "This process is subject to the Yukon territory agreement.",
    id: "An1rlj",
    description:
      "Notice that a process is subject to the Yukon territory agreement",
  }),
};

export const formValuesToProcessCoreRequirements = (
  formValues: FormValues,
): UpdateProcessCoreRequirementsInput => {
  const {
    processIntent,
    knownNumberOfPositions,
    numberOfPositions,
    exceedsLocationLimit,
    landClaimAgreements,
    officePresence,
    mainOffice,
    locations,
    language,
    securityClearance,
  } = formValues;

  return {
    processIntent,
    language: language ?? undefined, // can't be set to null, assume not updating if empty
    securityClearance: securityClearance ?? undefined, // can't be set to null, assume not updating if empty
    knownNumberOfPositions: knownNumberOfPositions ?? null,
    numberOfPositions: numberOfPositions ? Number(numberOfPositions) : null,
    exceedsLocationLimit: exceedsLocationLimit ?? false,
    landClaimAgreements: hasConditionalRequirements(processIntent)
      ? (landClaimAgreements ?? [])
      : [],
    officePresence: officePresence ?? [],
    locations: {
      sync: [
        ...(mainOffice ? [{ id: mainOffice, isMainOffice: true }] : []),
        ...(locations ?? [])
          .filter((id) => id !== mainOffice)
          .map((id) => ({ id, isMainOffice: false })),
      ],
    },
  };
};

export const officePresenceDescriptions: Record<
  OfficePresence,
  MessageDescriptor
> = {
  [OfficePresence.OnSite]: defineMessage({
    defaultMessage:
      "Successful candidates are required to work onsite. Telework is only permitted as an exception with management approval. Successful candidates are required to reside within commutable distance of the designated office location.",
    id: "CeYvMt",
    description: "Description of on-site office presence",
  }),
  [OfficePresence.Hybrid]: defineMessage({
    defaultMessage:
      "Successful candidates are expected to work onsite in accordance with the <italic>Direction on Prescribed Presence in the Workplace</italic>. Those who reside 125 km or more from the designated office location may be required to relocate.",
    id: "dhAh3t",
    description: "Description of hybrid office presence",
  }),
  [OfficePresence.Remote]: defineMessage({
    defaultMessage:
      "As a measure to support regional inclusion, successful candidates residing in locations 125 km or more from the designated office location may not be required to relocate and may work remotely, pending management approval. Successful candidates who reside within the distance limit may be expected to work onsite in accordance with the <italic>Direction on Prescribed Presence in the Workplace</italic>.",
    id: "FIatyU",
    description: "Description of remote office presence",
  }),
};
