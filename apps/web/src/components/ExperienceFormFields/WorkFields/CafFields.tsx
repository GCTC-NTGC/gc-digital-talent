import { useIntl } from "react-intl";
import { useQuery } from "urql";

import { localizedEnumToOptions, RadioGroup } from "@gc-digital-talent/forms";
import type { CafFieldsOptionsQuery } from "@gc-digital-talent/graphql";
import { graphql } from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import { errorMessages, narrowEnumType } from "@gc-digital-talent/i18n";
import { Loading } from "@gc-digital-talent/ui";

import type { SubExperienceFormProps } from "~/types/experience";

const CafFieldsOptions_Query = graphql(/* GraphQL */ `
  query CafFieldsOptions {
    cafEmploymentTypes: localizedEnumOptions(enumName: "CafEmploymentType") {
      ... on LocalizedCafEmploymentType {
        value
        label {
          localized
        }
      }
    }
    cafForces: localizedEnumOptions(enumName: "CafForce") {
      ... on LocalizedCafForce {
        value
        label {
          localized
        }
      }
    }
    cafRanks: localizedEnumOptions(enumName: "CafRank") {
      ... on LocalizedCafRank {
        value
        label {
          localized
        }
      }
    }
  }
`);

const CafFields = ({ labels }: SubExperienceFormProps) => {
  const intl = useIntl();
  const [{ data, fetching }] = useQuery<CafFieldsOptionsQuery>({
    query: CafFieldsOptions_Query,
  });

  return (
    <>
      {fetching ? (
        <Loading inline />
      ) : (
        <>
          <RadioGroup
            idPrefix="cafEmploymentType"
            name="cafEmploymentType"
            legend={labels.cafEmploymentType}
            items={localizedEnumToOptions(
              narrowEnumType(
                unpackMaybes(data?.cafEmploymentTypes),
                "CafEmploymentType",
              ),
              intl,
            )}
            rules={{ required: intl.formatMessage(errorMessages.required) }}
          />
          <RadioGroup
            idPrefix="cafForce"
            name="cafForce"
            legend={intl.formatMessage({
              defaultMessage: "Military force",
              id: "kdXBAS",
              description: "Label for the military force radio group",
            })}
            items={localizedEnumToOptions(
              narrowEnumType(unpackMaybes(data?.cafForces), "CafForce"),
              intl,
            )}
            rules={{ required: intl.formatMessage(errorMessages.required) }}
          />
          <RadioGroup
            idPrefix="cafRank"
            name="cafRank"
            legend={labels.cafRank}
            items={localizedEnumToOptions(
              narrowEnumType(unpackMaybes(data?.cafRanks), "CafRank"),
              intl,
            )}
            rules={{ required: intl.formatMessage(errorMessages.required) }}
          />
        </>
      )}
    </>
  );
};

export default CafFields;
