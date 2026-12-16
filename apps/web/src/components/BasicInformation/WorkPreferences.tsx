import { useIntl } from "react-intl";

import type { FragmentType } from "@gc-digital-talent/graphql";
import {
  getFragment,
  graphql,
  PositionDuration,
} from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import {
  localizedString,
  commonMessages,
  EmploymentDuration,
  getEmploymentDuration,
  narrowEnumType,
} from "@gc-digital-talent/i18n";
import { Caption, Ul } from "@gc-digital-talent/ui";

import profileMessages from "~/messages/profileMessages";
import { formatLocation } from "~/utils/userUtils";

import BoolCheckIcon from "../BoolCheckIcon/BoolCheckIcon";
import FieldDisplay from "../FieldDisplay/FieldDisplay";

const WorkPreferences_Fragment = graphql(/* GraphQL */ `
  fragment WorkPreferences on User {
    acceptedOperationalRequirements {
      value
      label {
        localized
      }
    }
    positionDuration
    locationPreferences {
      value
      label {
        localized
      }
    }
    flexibleWorkLocations {
      value
      label {
        localized
      }
    }
    locationExemptions
    currentCity
    currentProvince {
      label {
        localized
      }
    }
  }
`);

const WorkPreferencesOptions_Fragment = graphql(/* GraphQL */ `
  fragment WorkPreferencesOptions on Query {
    operationalRequirements: localizedEnumOptions(
      enumName: "OperationalRequirement"
    ) {
      ... on LocalizedOperationalRequirement {
        value
        label {
          localized
        }
      }
    }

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

interface WorkPreferencesProps {
  workPreferencesQuery: FragmentType<typeof WorkPreferences_Fragment>;
  workPreferencesOptionsQuery: FragmentType<
    typeof WorkPreferencesOptions_Fragment
  >;
}

const WorkPreferences = ({
  workPreferencesQuery,
  workPreferencesOptionsQuery,
}: WorkPreferencesProps) => {
  const intl = useIntl();
  const notProvided = intl.formatMessage(commonMessages.notProvided);
  const workPreferences = getFragment(
    WorkPreferences_Fragment,
    workPreferencesQuery,
  );
  const workPreferencesOptions = getFragment(
    WorkPreferencesOptions_Fragment,
    workPreferencesOptionsQuery,
  );

  const {
    acceptedOperationalRequirements,
    positionDuration,
    locationPreferences,
    flexibleWorkLocations,
    locationExemptions,
    currentCity,
    currentProvince,
  } = workPreferences;

  const locations = unpackMaybes(locationPreferences);
  const userLocations: string[] = unpackMaybes(flexibleWorkLocations).map(
    (loc) => loc.value as string,
  );
  const operationalRequirements = narrowEnumType(
    unpackMaybes(workPreferencesOptions.operationalRequirements),
    "OperationalRequirement",
  );
  const locationOptions = narrowEnumType(
    unpackMaybes(workPreferencesOptions.flexibleWorkLocation),
    "FlexibleWorkLocation",
  );
  const acceptedRequirements = unpackMaybes(
    acceptedOperationalRequirements,
  ).map((operationalRequirement) => String(operationalRequirement.value));

  return (
    <div className="grid gap-6 xs:grid-cols-1">
      <FieldDisplay
        label={intl.formatMessage(profileMessages.contractDuration)}
      >
        {positionDuration ? (
          <div className="flex flex-col">
            {positionDuration?.includes(PositionDuration.Temporary) ? (
              <>
                <span>
                  {intl.formatMessage({
                    defaultMessage: "Any duration",
                    id: "w2luTd",
                    description: "Message for position duration field display",
                  })}
                </span>
                <Caption>
                  {intl.formatMessage({
                    defaultMessage: "Short term, long term, or indeterminate",
                    id: "deKE7f",
                    description:
                      "Description for position duration field display",
                  })}
                </Caption>
              </>
            ) : (
              <>
                <span>
                  {intl.formatMessage(
                    getEmploymentDuration(
                      EmploymentDuration.Indeterminate,
                      "short",
                    ),
                  )}
                </span>{" "}
                <Caption>
                  {intl.formatMessage({
                    defaultMessage: "Permanent only",
                    id: "3bdGj/",
                    description:
                      "Description for position duration field display",
                  })}
                </Caption>
              </>
            )}
          </div>
        ) : (
          notProvided
        )}
      </FieldDisplay>
      <FieldDisplay
        label={intl.formatMessage(profileMessages.acceptableRequirements)}
      >
        {acceptedRequirements?.length ? (
          <Ul>
            {acceptedRequirements.map((requirement) => {
              const label = localizedString(
                operationalRequirements.find(
                  (or) => String(or.value) === requirement,
                )?.label.localized,
                { intl, fallback: requirement },
              );
              return <li key={requirement}>{label}</li>;
            })}
          </Ul>
        ) : (
          notProvided
        )}
      </FieldDisplay>
      <FieldDisplay label={intl.formatMessage(profileMessages.currentLocation)}>
        {formatLocation({
          city: currentCity,
          region: currentProvince,
          intl,
        })}
      </FieldDisplay>
      <FieldDisplay
        label={intl.formatMessage(profileMessages.workLocationPreferences)}
      ></FieldDisplay>
      {locations?.length ? (
        <Ul>
          {locations.map((location) => (
            <li key={location.value}>{location?.label.localized}</li>
          ))}
        </Ul>
      ) : (
        notProvided
      )}
      <FieldDisplay
        label={intl.formatMessage(profileMessages.flexibleWorkLocationOptions)}
      >
        <Ul unStyled noIndent inside>
          {locationOptions.map((location) => (
            <li key={location.value}>
              <BoolCheckIcon
                value={userLocations.includes(location.value)}
                trueLabel={intl.formatMessage(commonMessages.interested)}
                falseLabel={intl.formatMessage(commonMessages.notInterested)}
              >
                {location.label.localized}
              </BoolCheckIcon>
            </li>
          ))}
        </Ul>
      </FieldDisplay>
      {locationExemptions && (
        <FieldDisplay
          label={intl.formatMessage({
            defaultMessage: "Location exclusions",
            id: "+SoiCw",
            description: "Location specifics label",
          })}
        >
          {locationExemptions}
        </FieldDisplay>
      )}
    </div>
  );
};

export default WorkPreferences;
