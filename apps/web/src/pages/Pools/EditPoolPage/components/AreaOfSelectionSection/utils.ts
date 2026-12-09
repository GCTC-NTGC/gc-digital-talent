import { defineMessage, defineMessages } from "react-intl";

import { SelectionScope } from "@gc-digital-talent/graphql";

export interface FormValues {
  selectionScope?: SelectionScope | null;
}

export const dataToFormValues = (
  selectionScope: SelectionScope | null | undefined,
): FormValues => ({
  selectionScope: selectionScope ?? undefined,
});

export const advertisementScopeLegend = defineMessage({
  defaultMessage: "Advertisement scope",
  id: "E+P5Lr",
  description: "Legend for the advertisement scope field",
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
