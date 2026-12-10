import { defineMessage, defineMessages } from "react-intl";

import type {
  EditPoolAreaOfSelectionFragment,
  AreaOfSelectionScope,
} from "@gc-digital-talent/graphql";
import { SelectionScope } from "@gc-digital-talent/graphql";

export interface FormValues {
  selectionScope?: SelectionScope | null;
  areaOfSelectionScope?: AreaOfSelectionScope | null;
}

export const dataToFormValues = (
  pool: EditPoolAreaOfSelectionFragment,
): FormValues => ({
  selectionScope: pool.selectionScope?.value ?? undefined,
  areaOfSelectionScope: pool.areaOfSelectionScope?.value ?? undefined,
});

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

export const nationalAreaOfSelectionNotice = defineMessages({
  title: {
    defaultMessage: "National area of selection",
    id: "uFzc3C",
    description:
      "Title for the national area of selection informational notice",
  },
  body: {
    defaultMessage:
      "“Persons residing in Canada, and Canadian citizens and permanent residents abroad”",
    id: "PnVs9d",
    description: "Body for the national area of selection informational notice",
  },
  learnMore: {
    defaultMessage:
      "Learn more about area of selection in the <strong>Spotlight on area of selection</strong>",
    id: "4Ar+Bf",
    description:
      "Learn more text for the national area of selection informational notice",
  },
});
