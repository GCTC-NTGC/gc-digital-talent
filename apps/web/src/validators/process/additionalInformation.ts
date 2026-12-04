import type { LocalizedString } from "@gc-digital-talent/graphql";

interface AdditionalInformationFields {
  additionalInformation?: LocalizedString | null;
}

export function hasAllEmptyFields({
  additionalInformation,
}: AdditionalInformationFields): boolean {
  return !!(!additionalInformation?.en && !additionalInformation?.fr);
}

export function hasOneEmptyField({
  additionalInformation,
}: AdditionalInformationFields): boolean {
  return (
    !!(additionalInformation?.en && !additionalInformation?.fr) ||
    !!(additionalInformation?.fr && !additionalInformation.en)
  );
}
