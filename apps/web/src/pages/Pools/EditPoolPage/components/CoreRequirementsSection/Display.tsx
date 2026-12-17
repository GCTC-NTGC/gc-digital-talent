import { useIntl } from "react-intl";
import { tv } from "tailwind-variants";

import { useFeatureFlags } from "@gc-digital-talent/env";
import type { EditPoolCoreRequirementsFragment } from "@gc-digital-talent/graphql";
import { ProcessIntent } from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import {
  localizedString,
  commonMessages,
  getLocale,
} from "@gc-digital-talent/i18n";
import { Ul } from "@gc-digital-talent/ui";

import ToggleForm from "~/components/ToggleForm/ToggleForm";
import processMessages from "~/messages/processMessages";
import { getLocationName } from "~/utils/poolUtils";

import type { DisplayProps } from "../../types";
import { hasConditionalRequirements, isNumberOfPositionsKnown } from "./utils";

const grid = tv({
  base: "grid gap-6 xs:grid-cols-2",
  variants: {
    four: {
      true: "sm:grid-cols-4",
      false: "sm:grid-cols-3",
    },
  },
});

/**
 * @deprecated Remove with FEATURE_JOB_POSTER_POLICY_COMPLIANCE
 **/
const DeprecatedDisplay = ({
  pool,
}: DisplayProps<EditPoolCoreRequirementsFragment>) => {
  const intl = useIntl();
  const locale = getLocale(intl);
  const notProvided = intl.formatMessage(commonMessages.notProvided);
  const { language, securityClearance, location, isRemote } = pool;

  const hasLocation = isRemote || (!!location?.en && !!location?.fr);

  return (
    <>
      <div className={grid({ four: !!location?.[locale] })}>
        <ToggleForm.FieldDisplay
          hasError={!language}
          label={intl.formatMessage(processMessages.languageRequirement)}
        >
          {localizedString(language?.label?.localized, { intl })}
        </ToggleForm.FieldDisplay>
        <ToggleForm.FieldDisplay
          hasError={!securityClearance}
          label={intl.formatMessage(processMessages.securityRequirement)}
        >
          {localizedString(securityClearance?.label?.localized, { intl })}
        </ToggleForm.FieldDisplay>
        {isRemote ? (
          <ToggleForm.FieldDisplay
            hasError={!hasLocation}
            label={intl.formatMessage(processMessages.location)}
          >
            {intl.formatMessage(commonMessages.remote) || notProvided}
          </ToggleForm.FieldDisplay>
        ) : (
          <>
            <ToggleForm.FieldDisplay
              hasError={!hasLocation}
              label={intl.formatMessage(processMessages.location)}
              appendLanguageToLabel={"en"}
            >
              {location?.en ?? notProvided}
            </ToggleForm.FieldDisplay>
            <ToggleForm.FieldDisplay
              hasError={!hasLocation}
              label={intl.formatMessage(processMessages.location)}
              appendLanguageToLabel={"fr"}
            >
              {location?.fr ?? notProvided}
            </ToggleForm.FieldDisplay>
          </>
        )}
      </div>
    </>
  );
};

const PolicyCompliantDisplay = ({
  pool,
}: DisplayProps<EditPoolCoreRequirementsFragment>) => {
  const intl = useIntl();
  const notProvided = intl.formatMessage(commonMessages.notProvided);
  const {
    processIntent,
    knownNumberOfPositions,
    numberOfPositions,
    exceedsLocationLimit,
    mainOffice,
    locations,
    landClaimAgreements,
    officePresence,
    language,
    securityClearance,
  } = pool;

  const isConditional = hasConditionalRequirements(processIntent?.value);
  const isAnticipatory = processIntent?.value === ProcessIntent.Anticipatory;
  const numberOfPositionsIsKnown = isNumberOfPositionsKnown(
    processIntent?.value,
    knownNumberOfPositions?.value,
  );
  const otherLocations = unpackMaybes(locations).filter(
    (location) => !location.isMainOffice,
  );

  return (
    <div className="grid gap-6 xs:grid-cols-2">
      <ToggleForm.FieldDisplay
        hasError={!processIntent}
        label={intl.formatMessage(processMessages.processIntent)}
        className="xs:col-span-2"
      >
        {processIntent?.label?.localized ?? notProvided}
      </ToggleForm.FieldDisplay>

      {isAnticipatory && (
        <ToggleForm.FieldDisplay
          hasError={!knownNumberOfPositions}
          label={intl.formatMessage(processMessages.knownNumberOfPositions)}
        >
          {knownNumberOfPositions?.label?.localized ?? notProvided}
        </ToggleForm.FieldDisplay>
      )}

      {numberOfPositionsIsKnown && (
        <ToggleForm.FieldDisplay
          hasError={!numberOfPositions}
          label={intl.formatMessage(processMessages.numberOfPositions)}
          className={!isAnticipatory ? "col-span-2" : ""}
        >
          {numberOfPositions ?? notProvided}
        </ToggleForm.FieldDisplay>
      )}

      {isConditional && (
        <>
          <ToggleForm.FieldDisplay
            hasError={!mainOffice}
            label={intl.formatMessage(processMessages.mainOffice)}
            className="xs:col-span-2"
          >
            {getLocationName(
              mainOffice?.name?.localized,
              mainOffice?.provinceTerritory?.label.localized,
            ) ?? notProvided}
          </ToggleForm.FieldDisplay>

          <ToggleForm.FieldDisplay
            className="xs:col-span-2"
            label={intl.formatMessage(processMessages.additionalLocations)}
          >
            {exceedsLocationLimit ? (
              intl.formatMessage(processMessages.exceedsLocationLimit)
            ) : otherLocations.length ? (
              <Ul space="sm">
                {otherLocations.map((location) => (
                  <li key={location.id}>
                    {getLocationName(
                      location.name?.localized,
                      location.provinceTerritory?.label.localized,
                    )}
                  </li>
                ))}
              </Ul>
            ) : (
              notProvided
            )}
          </ToggleForm.FieldDisplay>

          <ToggleForm.FieldDisplay
            className="xs:col-span-2"
            label={intl.formatMessage({
              defaultMessage: "Land claim agreements",
              id: "Ybn6+Q",
              description:
                "Label for the land claim agreements a process is subject to",
            })}
          >
            {landClaimAgreements?.length ? (
              <Ul space="sm">
                {landClaimAgreements.map((landClaimAgreement) => (
                  <li key={landClaimAgreement.value}>
                    {landClaimAgreement.label?.localized}
                  </li>
                ))}
              </Ul>
            ) : (
              notProvided
            )}
          </ToggleForm.FieldDisplay>

          <ToggleForm.FieldDisplay
            className="xs:col-span-2"
            hasError={!officePresence?.length}
            label={intl.formatMessage(processMessages.officePresence)}
          >
            {officePresence?.length ? (
              <Ul space="sm">
                {officePresence.map((presence) => (
                  <li key={presence.value}>{presence.label?.localized}</li>
                ))}
              </Ul>
            ) : (
              notProvided
            )}
          </ToggleForm.FieldDisplay>
        </>
      )}

      <ToggleForm.FieldDisplay
        hasError={!language}
        label={intl.formatMessage(processMessages.languageRequirement)}
      >
        {language?.label?.localized ?? notProvided}
      </ToggleForm.FieldDisplay>

      <ToggleForm.FieldDisplay
        hasError={!securityClearance}
        label={intl.formatMessage(processMessages.securityRequirement)}
      >
        {securityClearance?.label?.localized ?? notProvided}
      </ToggleForm.FieldDisplay>
    </div>
  );
};

const Display = ({
  pool,
  subtitle,
}: DisplayProps<EditPoolCoreRequirementsFragment>) => {
  const { jobPosterPolicyCompliance } = useFeatureFlags();

  return (
    <>
      {subtitle && <p className="mb-6">{subtitle}</p>}
      {jobPosterPolicyCompliance ? (
        <PolicyCompliantDisplay pool={pool} />
      ) : (
        <DeprecatedDisplay pool={pool} />
      )}
    </>
  );
};

export default Display;
