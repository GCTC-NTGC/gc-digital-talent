import { graphql } from "@gc-digital-talent/graphql";

export const FlexibleWorkLocationOptions_Fragment = graphql(/* GraphQL */ `
  fragment FlexibleWorkLocationOptionsFragment on Query {
    flexibleWorkLocation: localizedEnumOptions(
      enumName: "FlexibleWorkLocation"
    ) {
      ... on LocalizedFlexibleWorkLocation {
        value
        label {
          localized
        }
      }
    }
  }
`);
