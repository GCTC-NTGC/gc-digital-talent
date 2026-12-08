import { useEffect } from "react";
import { useFormContext } from "react-hook-form";
import { useIntl } from "react-intl";

import {
  Checklist,
  Field,
  Input,
  RadioGroup,
  SwitchInput,
} from "@gc-digital-talent/forms";
import {
  getFragment,
  graphql,
  ProcessIntent,
  type FragmentType,
} from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import {
  commonMessages,
  ENUM_SORT_ORDER,
  errorMessages,
  narrowEnumType,
  sortLocalizedEnumOptions,
} from "@gc-digital-talent/i18n";
import { Notice, Ul } from "@gc-digital-talent/ui";

import processMessages from "~/messages/processMessages";

import LocationInput from "./LocationInput";
import {
  hasConditionalRequirements,
  isNumberOfPositionsKnown,
  landClaimAgreementNotices,
  officePresenceDescriptions,
  type FormValues,
} from "./utils";

const ConditionalCoreRequirementsOptions_Fragment = graphql(/* GraphQL */ `
  fragment ConditionalCoreRequirementsOptions on Query {
    knownNumberOfPositions: localizedEnumOptions(
      enumName: "NumberOfPositions"
    ) {
      ... on LocalizedNumberOfPositions {
        value
        label {
          localized
        }
      }
    }
    officePresences: localizedEnumOptions(enumName: "OfficePresence") {
      ... on LocalizedOfficePresence {
        value
        label {
          localized
        }
      }
    }
    landClaimAgreements: localizedEnumOptions(enumName: "LandClaimAgreements") {
      ... on LocalizedLandClaimAgreements {
        value
        label {
          localized
        }
      }
    }
  }
`);

interface ConditionalCoreRequirementsProps {
  query?: FragmentType<typeof ConditionalCoreRequirementsOptions_Fragment>;
}

const ConditionalCoreRequirements = ({
  query,
}: ConditionalCoreRequirementsProps) => {
  const intl = useIntl();
  const options = getFragment(
    ConditionalCoreRequirementsOptions_Fragment,
    query,
  );
  const { watch, resetField } = useFormContext<FormValues>();
  const [
    intent,
    knownNumber,
    mainOfficeId,
    locationIds,
    exceedsLocationLimit,
    landClaimAgreements,
  ] = watch([
    "processIntent",
    "knownNumberOfPositions",
    "mainOffice",
    "locations",
    "exceedsLocationLimit",
    "landClaimAgreements",
  ]);

  const selectedLocationIds = [
    ...(mainOfficeId ? [mainOfficeId] : []),
    ...(locationIds ?? []),
  ];

  const isConditional = hasConditionalRequirements(intent);
  const numberOfPositionsIsKnown = isNumberOfPositionsKnown(
    intent,
    knownNumber,
  );

  /**
   * Reset un-rendered fields
   */
  useEffect(() => {
    const resetDirtyField = (name: keyof FormValues) => {
      resetField(name, { keepDirty: false, defaultValue: null });
    };

    if (!isConditional) {
      resetDirtyField("knownNumberOfPositions");
      resetDirtyField("numberOfPositions");
      resetDirtyField("exceedsLocationLimit");
      resetDirtyField("officePresence");
      resetDirtyField("mainOffice");
      resetDirtyField("locations");
      resetDirtyField("landClaimAgreements");
      return;
    }

    if (intent !== ProcessIntent.Anticipatory) {
      resetDirtyField("knownNumberOfPositions");
    }

    if (!numberOfPositionsIsKnown) {
      resetDirtyField("numberOfPositions");
    }

    if (exceedsLocationLimit) {
      resetDirtyField("locations");
      resetDirtyField("landClaimAgreements");
    }
  }, [
    resetField,
    isConditional,
    intent,
    numberOfPositionsIsKnown,
    exceedsLocationLimit,
  ]);

  if (!isConditional) {
    return intent === ProcessIntent.PoolCandidates ? (
      <Notice.Root small>
        <Notice.Content>
          <p>
            {intl.formatMessage({
              defaultMessage:
                "Various locations: For pool processes, the location of work will be decided by the organization seeking to make a hire from the pool.",
              id: "V1Lg2k",
              description:
                "Note about locations for a process with the intent of creating a pool of candidates",
            })}
          </p>
        </Notice.Content>
      </Notice.Root>
    ) : null;
  }

  const notAvailable = intl.formatMessage(commonMessages.notAvailable);

  return (
    <>
      {intent === ProcessIntent.Anticipatory && (
        <RadioGroup
          idPrefix="knownNumberOfPositions"
          name="knownNumberOfPositions"
          id="knownNumberOfPositions"
          legend={intl.formatMessage(processMessages.knownNumberOfPositions)}
          rules={{
            required: intl.formatMessage(errorMessages.required),
          }}
          items={sortLocalizedEnumOptions(
            ENUM_SORT_ORDER.KNOWN_NUMBER_OF_POSITIONS,
            narrowEnumType(
              unpackMaybes(options?.knownNumberOfPositions),
              "NumberOfPositions",
            ),
          ).map((knownOrUnknown) => ({
            value: knownOrUnknown.value,
            label: knownOrUnknown.label?.localized ?? notAvailable,
          }))}
        />
      )}

      {numberOfPositionsIsKnown && (
        <Input
          id="numberOfPositions"
          name="numberOfPositions"
          type="number"
          label={intl.formatMessage(processMessages.numberOfPositions)}
          rules={{
            required: intl.formatMessage(errorMessages.required),
          }}
        />
      )}

      <Field.Fieldset>
        <Field.Legend className="mb-3 text-lg font-bold">
          {intl.formatMessage(processMessages.mainOffice)}
        </Field.Legend>
        <LocationInput
          id="mainOffice"
          includeIds={
            selectedLocationIds.length ? selectedLocationIds : undefined
          }
          label={intl.formatMessage(processMessages.city)}
        />
      </Field.Fieldset>

      <Field.Fieldset>
        <Field.Legend className="mb-3 text-lg font-bold">
          {intl.formatMessage(processMessages.additionalLocations)}
        </Field.Legend>
        <Field.BoundingBox>
          <SwitchInput
            id="exceedsLocationLimit"
            name="exceedsLocationLimit"
            aria-describedby="exceedsLocationLimitDesc"
            color="secondary"
            label={intl.formatMessage(processMessages.exceedsLocationLimit)}
          />
        </Field.BoundingBox>
        <Field.Descriptions
          ids={{ context: "exceedsLocationLimitDesc", error: "" }}
          context={intl.formatMessage({
            defaultMessage:
              "Various locations: For processes hiring for specific positions and listing various locations, this indicates that there are multiple opportunities in different locations across Canada.",
            id: "R0Kqpr",
            description:
              "Description for field indicating a process exceeds the location limit",
          })}
        />

        {!exceedsLocationLimit && (
          <div className="mt-3">
            <LocationInput
              id="locations"
              label={intl.formatMessage({
                defaultMessage: "Other office locations",
                id: "0dcWLk",
                description: "Label for other process office locations",
              })}
              includeIds={
                selectedLocationIds.length ? selectedLocationIds : undefined
              }
              isMulti
            />
          </div>
        )}
      </Field.Fieldset>

      {exceedsLocationLimit ? (
        <Checklist
          idPrefix="landClaimAgreements"
          id="landClaimAgreements"
          name="landClaimAgreements"
          legend={intl.formatMessage({
            defaultMessage: "Land claim agreements",
            id: "Ybn6+Q",
            description:
              "Label for the land claim agreements a process is subject to",
          })}
          items={narrowEnumType(
            unpackMaybes(options?.landClaimAgreements),
            "LandClaimAgreements",
          ).map((landClaimAgreement) => ({
            value: landClaimAgreement.value,
            label: landClaimAgreement.label?.localized ?? notAvailable,
          }))}
        />
      ) : (
        !!landClaimAgreements?.length && (
          <Notice.Root small>
            <Notice.Content>
              <Ul>
                {landClaimAgreements.map((landClaimAgreement) => (
                  <li key={landClaimAgreement}>
                    {intl.formatMessage(
                      landClaimAgreementNotices[landClaimAgreement],
                    )}
                  </li>
                ))}
              </Ul>
            </Notice.Content>
          </Notice.Root>
        )
      )}

      <Checklist
        idPrefix="officePresence"
        id="officePresence"
        name="officePresence"
        legend={intl.formatMessage(processMessages.officePresence)}
        rules={{
          required: intl.formatMessage(errorMessages.required),
        }}
        items={sortLocalizedEnumOptions(
          ENUM_SORT_ORDER.OFFICE_PRESENCE,
          narrowEnumType(
            unpackMaybes(options?.officePresences),
            "OfficePresence",
          ),
        ).map((officePresence) => ({
          value: officePresence.value,
          label: officePresence.label?.localized ?? notAvailable,
          contentBelow: officePresenceDescriptions[officePresence.value]
            ? intl.formatMessage(
                officePresenceDescriptions[officePresence.value],
              )
            : null,
        }))}
      />
    </>
  );
};

export default ConditionalCoreRequirements;
