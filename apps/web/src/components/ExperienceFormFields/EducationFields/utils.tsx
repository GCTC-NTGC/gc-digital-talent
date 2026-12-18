import type { IntlShape } from "react-intl";

import { localizedEnumToOptions } from "@gc-digital-talent/forms";
import {
  DegreeType,
  EducationStatus,
  EducationType,
  FellowshipType,
  graphql,
  type EducationOptionsQuery,
} from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import { narrowEnumType } from "@gc-digital-talent/i18n";

export const EducationOptions_Query = graphql(/* GraphQL */ `
  query EducationOptions {
    educationTypes: localizedEnumOptions(enumName: "EducationType") {
      ... on LocalizedEducationType {
        value
        label {
          localized
        }
      }
    }
    degreeTypes: localizedEnumOptions(enumName: "DegreeType") {
      ... on LocalizedDegreeType {
        value
        label {
          localized
        }
      }
    }
    fellowshipTypes: localizedEnumOptions(enumName: "FellowshipType") {
      ... on LocalizedFellowshipType {
        value
        label {
          localized
        }
      }
    }
    educationStatuses: localizedEnumOptions(enumName: "EducationStatus") {
      ... on LocalizedEducationStatus {
        value
        label {
          localized
        }
      }
    }
  }
`);

export const getEducationTypeOptions = (
  educationTypes: EducationOptionsQuery["educationTypes"] | undefined,
  intl: IntlShape,
) => {
  return localizedEnumToOptions(
    narrowEnumType(unpackMaybes(educationTypes), "EducationType"),
    intl,
    [
      EducationType.DegreeDiplomaCertificate,
      EducationType.LicenseAccreditation,
      EducationType.ProfessionalCertification,
      EducationType.IndividualCourse,
      EducationType.Fellowship,
      EducationType.Other,
    ],
  );
};

export const getDegreeTypeOptions = (
  degreeTypes: EducationOptionsQuery["degreeTypes"] | undefined,
  intl: IntlShape,
) => {
  return localizedEnumToOptions(
    narrowEnumType(unpackMaybes(degreeTypes), "DegreeType"),
    intl,
    [
      DegreeType.HighSchool,
      DegreeType.CollegeDiploma,
      DegreeType.BachelorsDegree,
      DegreeType.MastersDegree,
      DegreeType.Phd,
    ],
  );
};

export const getFellowshipTypeOptions = (
  fellowshipTypes: EducationOptionsQuery["fellowshipTypes"] | undefined,
  intl: IntlShape,
) => {
  return localizedEnumToOptions(
    narrowEnumType(unpackMaybes(fellowshipTypes), "FellowshipType"),
    intl,
    [
      FellowshipType.PostDoctoral,
      FellowshipType.Industry,
      FellowshipType.Other,
    ],
  );
};

export const getEducationStatusOptions = (
  educationStatuses: EducationOptionsQuery["educationStatuses"] | undefined,
  intl: IntlShape,
  licenseOrCertification: boolean,
) => {
  const statusesToUse: string[] = licenseOrCertification
    ? [
        EducationStatus.InProgress,
        EducationStatus.Success,
        EducationStatus.DidNotComplete,
      ]
    : [
        EducationStatus.InProgress,
        EducationStatus.SuccessCredential,
        EducationStatus.SuccessNoCredential,
        EducationStatus.DidNotComplete,
      ];
  return localizedEnumToOptions(
    narrowEnumType(unpackMaybes(educationStatuses), "EducationStatus").filter(
      (status) => statusesToUse.includes(status.value),
    ),
    intl,
    statusesToUse,
  );
};
