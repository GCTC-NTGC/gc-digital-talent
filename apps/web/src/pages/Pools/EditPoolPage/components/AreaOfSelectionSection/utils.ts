import { defineMessage, defineMessages } from "react-intl";

import type {
  EditPoolAreaOfSelectionFragment,
  AreaOfSelectionCriteria,
  AreaOfSelectionExclusionReason,
  SpecificStaffingType,
  UpdateProcessAreaOfSelectionInput,
} from "@gc-digital-talent/graphql";
import {
  AreaOfSelectionScope,
  IndeterminateType,
  PositionDuration,
  SelectionScope,
} from "@gc-digital-talent/graphql";

export interface FormValues {
  selectionScope?: SelectionScope | null;
  areaOfSelectionScope?: AreaOfSelectionScope | null;
  areaOfSelectionExclusionReason?: AreaOfSelectionExclusionReason | null;
  areaOfSelectionCriteria?: AreaOfSelectionCriteria[] | null;
  includesSlidingArea?: string[] | null;
  customAreaOfSelectionEn?: string | null;
  customAreaOfSelectionFr?: string | null;
  positionDuration?: PositionDuration[] | null;
  specificStaffingType?: SpecificStaffingType[] | null;
  indeterminateType?: IndeterminateType[] | null;
  employmentLengthYears?: string | null;
  employmentLengthMonths?: string | null;
  atLevelOpportunity?: string[] | null;
}

export const dataToFormValues = (
  pool: EditPoolAreaOfSelectionFragment,
): FormValues => ({
  selectionScope: pool.selectionScope?.value ?? undefined,
  areaOfSelectionScope: pool.areaOfSelectionScope?.value ?? undefined,
  areaOfSelectionExclusionReason:
    pool.areaOfSelectionExclusionReason?.value ?? undefined,
  areaOfSelectionCriteria:
    pool.areaOfSelectionCriteria?.map((c) => c.value) ?? [],
  includesSlidingArea: pool.includesSlidingArea ? ["includesSlidingArea"] : [],
  customAreaOfSelectionEn: pool.customAreaOfSelection?.en ?? "",
  customAreaOfSelectionFr: pool.customAreaOfSelection?.fr ?? "",
  positionDuration: pool.positionDuration?.map((d) => d.value) ?? [],
  specificStaffingType: pool.specificStaffingType?.map((s) => s.value) ?? [],
  indeterminateType: pool.indeterminateType?.map((i) => i.value) ?? [],
  employmentLengthYears:
    pool.employmentLengthYears != null
      ? String(pool.employmentLengthYears)
      : undefined,
  employmentLengthMonths:
    pool.employmentLengthMonths != null
      ? String(pool.employmentLengthMonths)
      : undefined,
  atLevelOpportunity: pool.atLevel ? ["atLevelOpportunity"] : [],
});

export type AreaOfSelectionSubmitData = Pick<
  UpdateProcessAreaOfSelectionInput,
  | "selectionScope"
  | "areaOfSelectionScope"
  | "areaOfSelectionExclusionReason"
  | "areaOfSelectionCriteria"
  | "includesSlidingArea"
  | "customAreaOfSelection"
  | "positionDuration"
  | "indeterminateType"
  | "specificStaffingType"
  | "employmentLengthYears"
  | "employmentLengthMonths"
  | "atLevel"
>;

const getIndeterminateType = (formValues: FormValues): IndeterminateType[] => {
  const isPermanent = !!formValues.positionDuration?.includes(
    PositionDuration.Permanent,
  );

  if (!isPermanent) {
    return [];
  }

  return formValues.selectionScope === SelectionScope.Internal
    ? (formValues.indeterminateType ?? [])
    : [IndeterminateType.Appointment];
};

export const formValuesToSubmitData = (
  formValues: FormValues,
): AreaOfSelectionSubmitData => {
  const isTemporary = !!formValues.positionDuration?.includes(
    PositionDuration.Temporary,
  );

  return {
    selectionScope: formValues.selectionScope ?? undefined,
    areaOfSelectionScope: formValues.areaOfSelectionScope ?? undefined,
    areaOfSelectionExclusionReason:
      formValues.areaOfSelectionScope === AreaOfSelectionScope.Exception
        ? (formValues.areaOfSelectionExclusionReason ?? undefined)
        : null,
    areaOfSelectionCriteria:
      formValues.areaOfSelectionScope === AreaOfSelectionScope.Exception ||
      formValues.areaOfSelectionScope === AreaOfSelectionScope.Custom
        ? (formValues.areaOfSelectionCriteria ?? [])
        : [],
    includesSlidingArea:
      formValues.areaOfSelectionScope === AreaOfSelectionScope.Exception ||
      formValues.areaOfSelectionScope === AreaOfSelectionScope.Custom
        ? !!formValues.includesSlidingArea?.includes("includesSlidingArea")
        : false,
    customAreaOfSelection:
      formValues.areaOfSelectionScope === AreaOfSelectionScope.Exception ||
      formValues.areaOfSelectionScope === AreaOfSelectionScope.Custom
        ? {
            en: formValues.customAreaOfSelectionEn,
            fr: formValues.customAreaOfSelectionFr,
          }
        : { en: null, fr: null },
    positionDuration: formValues.positionDuration ?? [],
    indeterminateType: getIndeterminateType(formValues),
    specificStaffingType: isTemporary
      ? (formValues.specificStaffingType ?? [])
      : [],
    employmentLengthYears:
      isTemporary && formValues.employmentLengthYears
        ? Number(formValues.employmentLengthYears)
        : null,
    employmentLengthMonths:
      isTemporary && formValues.employmentLengthMonths
        ? Number(formValues.employmentLengthMonths)
        : null,
    atLevel:
      formValues.selectionScope === SelectionScope.Internal
        ? !!formValues.atLevelOpportunity?.includes("atLevelOpportunity")
        : false,
  };
};

export const advertisementScopeLegend = defineMessage({
  defaultMessage: "Advertisement scope",
  id: "E+P5Lr",
  description: "Legend for the advertisement scope field",
});

export const applicantScopeLegend = defineMessage({
  defaultMessage: "Applicant scope",
  id: "3cRPuk",
  description: "Legend for the applicant scope field",
});

export const exclusionReasonLabel = defineMessage({
  defaultMessage: "Exclusion or exception reason",
  id: "yS3v4h",
  description: "Label for the exclusion or exception reason field",
});

export const areaOfSelectionCriteriaLegend = defineMessage({
  defaultMessage: "Area of selection criteria",
  id: "Y9/nPg",
  description: "Legend for the area of selection criteria field",
});

export const areaOfSelectionCriteriaRequiredError = defineMessage({
  defaultMessage:
    "This field is required when you select a custom area of selection. Select at least one of the options.",
  id: "XB7RwS",
  description: "Required error for the area of selection criteria field",
});

export const customAreaOfSelectionLabel = defineMessage({
  defaultMessage: "Area of selection",
  id: "zNgDex",
  description: "Label for a process' area of selection",
});

export const slidingAreaMessages = defineMessages({
  legend: {
    defaultMessage: "Sliding area of selection",
    id: "uvsHJU",
    description: "Legend for the sliding area of selection field",
  },
  option: {
    defaultMessage: "Yes, this includes a sliding area of selection.",
    id: "Xm72RS",
    description: "Checkbox option for including a sliding area of selection",
  },
});

export const positionDurationLegend = defineMessage({
  defaultMessage: "Position duration",
  id: "Dku5s4",
  description: "Legend for the position duration field",
});

export const positionDurationLabels = defineMessages({
  [PositionDuration.Permanent]: {
    defaultMessage: "Indeterminate",
    id: "arLZzL",
    description: "Label for the indeterminate (permanent) position duration",
  },
  [PositionDuration.Temporary]: {
    defaultMessage: "Specified period",
    id: "nI/tDZ",
    description: "Label for the specified period (temporary) position duration",
  },
});

export const indeterminateAppointmentNote = defineMessage({
  defaultMessage:
    "The staffing mechanism(s) used to fill this position will include <strong>indeterminate appointment</strong>.",
  id: "62eGbJ",
  description:
    "Note shown when the indeterminate position duration is selected",
});

export const indeterminateStaffingLegend = defineMessage({
  defaultMessage: "Indeterminate staffing mechanisms",
  id: "ZQsVhw",
  description: "Legend for the indeterminate staffing mechanism field",
});

export const indeterminateStaffingRequiredError = defineMessage({
  defaultMessage:
    "The position duration includes indeterminate. Select at least one indeterminate period staffing mechanism.",
  id: "zOlQhG",
  description: "Required error for the indeterminate staffing mechanism field",
});

export const specifiedPeriodStaffingLegend = defineMessage({
  defaultMessage: "Specified period staffing mechanisms",
  id: "JvHaiQ",
  description: "Legend for the specified period staffing mechanism field",
});

export const specifiedPeriodStaffingRequiredError = defineMessage({
  defaultMessage:
    "The position duration includes a specified period. Select at least one specified period staffing mechanism.",
  id: "wOA4HF",
  description:
    "Required error for the specified period staffing mechanism field",
});

export const employmentLengthLegend = defineMessage({
  defaultMessage: "Employment length",
  id: "rJzbtJ",
  description: "Legend for the employment length field",
});

export const employmentLengthMessages = defineMessages({
  yearsLabel: {
    defaultMessage: "Years",
    id: "+3c9wk",
    description: "Label for the employment length years field",
  },
  monthsLabel: {
    defaultMessage: "Months",
    id: "Oqa0HN",
    description: "Label for the employment length months field",
  },
  yearsLabelLowercase: {
    defaultMessage: "years",
    id: "w7CBcx",
    description:
      "Lowercase label for the employment length years, shown inline in a sentence",
  },
  monthsLabelLowercase: {
    defaultMessage: "months",
    id: "fWqmm5",
    description:
      "Lowercase label for the employment length months, shown inline in a sentence",
  },
  minimumError: {
    defaultMessage: "Employment length must be at least one month.",
    id: "nLCKh7",
    description:
      "Error shown when the employment length is set to zero years and zero months",
  },
});

export const atLevelOpportunityMessages = defineMessages({
  legend: {
    defaultMessage: "At-level opportunity",
    id: "0FyC+y",
    description: "Legend for the at level opportunity field",
  },
  option: {
    defaultMessage: "Advertise this as an at-level opportunity",
    id: "YOZMUG",
    description: "Checkbox option for advertising an at-level opportunity",
  },
});

export const selectionScopeDescriptions = defineMessages({
  [SelectionScope.External]: {
    defaultMessage: "Job application is open to the public.",
    id: "pMjND7",
    description: "Description of the externally advertised selection scope",
  },
  [SelectionScope.Internal]: {
    defaultMessage:
      "Employees of the Government of Canada and persons employed by the Government of Canada may apply.",
    id: "62NbV8",
    description: "Description of the internally advertised selection scope",
  },
});

export const areaOfSelectionLearnMore = defineMessage({
  defaultMessage:
    "To learn about the area of selection, visit <link>Spotlight on area of selection</link>",
  id: "ML9t/r",
  description:
    "Learn more link shown in the area of selection informational notices",
});

export const nationalAreaOfSelectionNotice = defineMessages({
  title: {
    defaultMessage: "National area of selection",
    id: "uFzc3C",
    description:
      "Title for the national area of selection informational notice",
  },
  body: {
    defaultMessage:
      "Persons residing in Canada, and Canadian citizens and permanent residents abroad.",
    id: "SibgjN",
    description: "Body for the national area of selection informational notice",
  },
});

export const departmentalAreaOfSelectionNotice = defineMessages({
  title: {
    defaultMessage: "Departmental area of selection",
    id: "OFrs4j",
    description:
      "Title for the departmental area of selection informational notice",
  },
  body: {
    defaultMessage: "Standard text provided by each department.",
    id: "GhKt6X",
    description:
      "Body for the departmental area of selection informational notice",
  },
});
