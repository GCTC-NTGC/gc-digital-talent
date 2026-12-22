import type {
  LocalizedString,
  PoolAreaOfSelection,
  PoolOpportunityLength,
} from "@gc-digital-talent/graphql";
import type { LocalizedEnumValue } from "@gc-digital-talent/i18n";

interface NullStateFields {
  workStream?: { id: string } | null;
  name?: LocalizedString | null;
}

/*
  Checks null state for advertisement details section of edit pool page.
  Note: The pool.classification should not be null, therefore it doesn't need to checked
*/
export function isInNullState({ workStream, name }: NullStateFields): boolean {
  return !!(!workStream && !name?.en && !name?.fr);
}

interface ClassificationFields extends NullStateFields {
  areaOfSelection?: LocalizedEnumValue<PoolAreaOfSelection> | null;
  classification?: { id: string } | null;
  department?: { id: string } | null;
  opportunityLength?: LocalizedEnumValue<PoolOpportunityLength> | null;
}

/**
 * @deprecated Remove with FEATURE_JOB_POSTER_POLICY_COMPLIANCE
 **/
export function hasEmptyRequiredFieldsDeprecated({
  areaOfSelection,
  classification,
  department,
  workStream,
  name,
  opportunityLength,
}: ClassificationFields): boolean {
  return !!(
    !areaOfSelection?.value ||
    !classification ||
    !department ||
    !workStream ||
    !name?.en ||
    !name?.fr ||
    !opportunityLength
  );
}

export function hasEmptyRequiredFields({
  classification,
  department,
  workStream,
  name,
}: ClassificationFields): boolean {
  return !!(
    !classification ||
    !department ||
    !workStream ||
    !name?.en ||
    !name?.fr
  );
}
