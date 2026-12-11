import {
  NumberOfPositions,
  ProcessIntent,
  type LocalizedString,
  type OfficePresence,
  type PoolLanguage,
  type SecurityStatus,
} from "@gc-digital-talent/graphql";
import { empty } from "@gc-digital-talent/helpers";
import type { LocalizedEnumValue } from "@gc-digital-talent/i18n";

interface CoreRequirementsFields {
  language?: LocalizedEnumValue<PoolLanguage> | null;
  securityClearance?: LocalizedEnumValue<SecurityStatus> | null;
  processIntent?: LocalizedEnumValue<ProcessIntent> | null;
  knownNumberOfPositions?: LocalizedEnumValue<NumberOfPositions> | null;
  numberOfPositions?: number | null;
  exceedsLocationLimit?: boolean | null;
  officePresence?: LocalizedEnumValue<OfficePresence>[] | null;
  mainOffice?: { id: string } | null;
  locations?: { id: string }[] | null;
}

interface CoreRequirementsFieldsDeprecated {
  language?: LocalizedEnumValue<PoolLanguage> | null;
  securityClearance?: LocalizedEnumValue<SecurityStatus> | null;
  location?: LocalizedString | null;
  isRemote?: boolean | null;
}

/**
 * @deprecated Remove with FEATURE_JOB_POSTER_POLICY_COMPLIANCE
 **/
export function hasAllEmptyFieldsDeprecated({
  language,
  securityClearance,
  location,
  isRemote,
}: CoreRequirementsFieldsDeprecated): boolean {
  const hasLocation = isRemote || (location?.en && location.fr);
  return !!(!language && !securityClearance && !hasLocation);
}

/**
 * @deprecated Remove with FEATURE_JOB_POSTER_POLICY_COMPLIANCE
 **/
export function hasEmptyRequiredFieldsDeprecated({
  language,
  securityClearance,
  location,
  isRemote,
}: CoreRequirementsFieldsDeprecated): boolean {
  const hasLocation = isRemote || (location?.en && location?.fr);
  return !!(!language || !securityClearance || !hasLocation);
}

export function hasAllEmptyFields({
  language,
  securityClearance,
  processIntent,
  knownNumberOfPositions,
  numberOfPositions,
  exceedsLocationLimit,
  officePresence,
  mainOffice,
  locations,
}: CoreRequirementsFields): boolean {
  return !(
    !!language ||
    !!securityClearance ||
    !!processIntent ||
    !!knownNumberOfPositions ||
    !empty(numberOfPositions) ||
    !!exceedsLocationLimit ||
    !!officePresence?.length ||
    !!mainOffice ||
    !!locations?.length
  );
}

export function hasEmptyRequiredFields({
  language,
  securityClearance,
  processIntent,
  knownNumberOfPositions,
  numberOfPositions,
  officePresence,
  mainOffice,
}: CoreRequirementsFields): boolean {
  if (!language || !securityClearance || !processIntent) {
    return true;
  }

  if (processIntent.value === ProcessIntent.PoolCandidates) {
    return false;
  }

  if (!officePresence?.length || !mainOffice) {
    return true;
  }

  if (
    processIntent.value === ProcessIntent.Anticipatory &&
    !knownNumberOfPositions
  ) {
    return true;
  }

  const numberOfPositionsIsKnown =
    processIntent.value === ProcessIntent.SpecificPositions ||
    (processIntent.value === ProcessIntent.Anticipatory &&
      knownNumberOfPositions?.value === NumberOfPositions.Specified);

  return numberOfPositionsIsKnown && empty(numberOfPositions);
}
