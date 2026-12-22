import { useIntl } from "react-intl";

import type { FieldLabels } from "@gc-digital-talent/forms";
import type { FragmentType } from "@gc-digital-talent/graphql";
import {
  getFragment,
  graphql,
  PositionDuration,
} from "@gc-digital-talent/graphql";
import { empty, notEmpty, unpackMaybes } from "@gc-digital-talent/helpers";
import {
  commonMessages,
  getOperationalRequirement,
  getWorkRegionsDetailed,
  narrowEnumType,
} from "@gc-digital-talent/i18n";
import { Ul } from "@gc-digital-talent/ui";

import BoolCheckIcon from "~/components/BoolCheckIcon/BoolCheckIcon";
import FieldDisplay from "~/components/FieldDisplay/FieldDisplay";
import profileMessages from "~/messages/profileMessages";
import { formatLocation } from "~/utils/userUtils";

import { FlexibleWorkLocationOptions_Fragment } from "./fragment";
export const WorkPreferencesDisplay_Fragment = graphql(/** GraphQL */ `
  fragment WorkPreferencesDisplay on User {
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
      value
      label {
        localized
      }
    }
  }
`);

interface DisplayProps {
  query: FragmentType<typeof WorkPreferencesDisplay_Fragment>;
  labels: FieldLabels;
  optionsQuery:
    | FragmentType<typeof FlexibleWorkLocationOptions_Fragment>
    | undefined;
}

const Display = ({ query, labels, optionsQuery }: DisplayProps) => {
  const intl = useIntl();
  const notProvided = intl.formatMessage(commonMessages.notProvided);
  const user = getFragment(WorkPreferencesDisplay_Fragment, query);
  const {
    acceptedOperationalRequirements,
    positionDuration,
    locationPreferences,
    flexibleWorkLocations,
    locationExemptions,
    currentCity,
    currentProvince,
  } = user;
  const locations = locationPreferences?.filter(notEmpty);
  const userLocations: string[] = unpackMaybes(flexibleWorkLocations).map(
    (loc) => loc.value as string,
  );
  const acceptedRequirements =
    acceptedOperationalRequirements?.filter(notEmpty);

  const durationMessage = intl.formatMessage(
    positionDuration?.includes(PositionDuration.Temporary)
      ? profileMessages.anyDuration
      : profileMessages.permanentDuration,
  );

  const locationOptions = narrowEnumType(
    unpackMaybes(
      getFragment(FlexibleWorkLocationOptions_Fragment, optionsQuery)
        ?.flexibleWorkLocation,
    ),
    "FlexibleWorkLocation",
  );

  return (
    <div className="grid gap-6">
      <FieldDisplay
        hasError={empty(positionDuration)}
        label={labels.contractDuration}
      >
        {positionDuration ? durationMessage : notProvided}
      </FieldDisplay>
      <div>
        <FieldDisplay label={labels.acceptedOperationalRequirements} />
        {acceptedRequirements?.length ? (
          <Ul>
            {acceptedRequirements.map((requirement) => (
              <li key={requirement.value}>
                {intl.formatMessage(
                  getOperationalRequirement(
                    requirement.value,
                    "firstPersonNoBold",
                  ),
                )}
              </li>
            ))}
          </Ul>
        ) : (
          notProvided
        )}
      </div>
      <FieldDisplay label={labels.currentLocation}>
        {formatLocation({
          city: currentCity,
          region: currentProvince,
          intl,
        })}
      </FieldDisplay>
      <div>
        <FieldDisplay
          label={intl.formatMessage(
            profileMessages.flexibleWorkLocationOptions,
          )}
        />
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
      </div>
      <div>
        <FieldDisplay
          label={intl.formatMessage({
            defaultMessage: "Job locations",
            id: "K+F5H7",
            description: "Job locations label",
          })}
        />
        {locations?.length ? (
          <Ul>
            {locations.map((location) => (
              <li key={location.value}>
                {intl.formatMessage(getWorkRegionsDetailed(location.value))}
              </li>
            ))}
          </Ul>
        ) : (
          notProvided
        )}
      </div>
      <FieldDisplay
        label={intl.formatMessage({
          defaultMessage: "Location exclusions",
          id: "+SoiCw",
          description: "Location specifics label",
        })}
      >
        {locationExemptions ?? notProvided}
      </FieldDisplay>
    </div>
  );
};

export default Display;
