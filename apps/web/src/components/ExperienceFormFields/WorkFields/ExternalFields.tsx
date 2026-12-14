import { useIntl } from "react-intl";
import { useQuery } from "urql";

import {
  Input,
  localizedEnumToOptions,
  RadioGroup,
} from "@gc-digital-talent/forms";
import type { ExternalWorkFieldOptionsQuery } from "@gc-digital-talent/graphql";
import { graphql } from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import { errorMessages, narrowEnumType } from "@gc-digital-talent/i18n";
import { Loading } from "@gc-digital-talent/ui";

import type { SubExperienceFormProps } from "~/types/experience";

import SupervisoryFields from "./SupervisoryFields";

const ExternalWorkFieldOptions_Query = graphql(/* GraphQL */ `
  query ExternalWorkFieldOptions {
    extSizeOfOrganizations: localizedEnumOptions(
      enumName: "ExternalSizeOfOrganization"
    ) {
      ... on LocalizedExternalSizeOfOrganization {
        value
        label {
          localized
        }
      }
    }
    extRoleSeniorities: localizedEnumOptions(
      enumName: "ExternalRoleSeniority"
    ) {
      ... on LocalizedExternalRoleSeniority {
        value
        label {
          localized
        }
      }
    }
  }
`);

const ExternalFields = ({
  labels,
  organizationSuggestions,
}: SubExperienceFormProps & { organizationSuggestions: string[] }) => {
  const intl = useIntl();
  const [{ data, fetching }] = useQuery<ExternalWorkFieldOptionsQuery>({
    query: ExternalWorkFieldOptions_Query,
  });

  return (
    <>
      {fetching ? (
        <Loading inline />
      ) : (
        <>
          <Input
            id="organization"
            label={labels.organization}
            placeholder={intl.formatMessage({
              defaultMessage: "Select or type an answer",
              id: "se/c4O",
              description: "Placeholder text for an input with options list",
            })}
            name="organization"
            type="text"
            rules={{ required: intl.formatMessage(errorMessages.required) }}
            list={
              organizationSuggestions.length
                ? "organizationSuggestions"
                : undefined
            }
          />
          {organizationSuggestions.length > 0 && (
            <datalist id="organizationSuggestions">
              {organizationSuggestions.map((suggestion) => {
                return (
                  <option
                    key={suggestion}
                    value={suggestion}
                    aria-label={suggestion}
                  />
                );
              })}
            </datalist>
          )}
          <Input
            id="team"
            label={labels.team}
            name="team"
            type="text"
            rules={{ required: intl.formatMessage(errorMessages.required) }}
          />
          <RadioGroup
            idPrefix="extSizeOfOrganization"
            name="extSizeOfOrganization"
            legend={labels.extSizeOfOrganization}
            items={localizedEnumToOptions(
              narrowEnumType(
                unpackMaybes(data?.extSizeOfOrganizations),
                "ExternalSizeOfOrganization",
              ),
              intl,
            )}
            rules={{ required: intl.formatMessage(errorMessages.required) }}
          />
          <RadioGroup
            idPrefix="extRoleSeniority"
            name="extRoleSeniority"
            legend={labels.extRoleSeniority}
            items={localizedEnumToOptions(
              narrowEnumType(
                unpackMaybes(data?.extRoleSeniorities),
                "ExternalRoleSeniority",
              ),
              intl,
            )}
            rules={{ required: intl.formatMessage(errorMessages.required) }}
          />
          <SupervisoryFields labels={labels} />
        </>
      )}
    </>
  );
};

export default ExternalFields;
