import { useFormContext, useWatch } from "react-hook-form";
import { useIntl } from "react-intl";

import type { CheckboxOption } from "@gc-digital-talent/forms";
import {
  Checklist,
  Field,
  Input,
  RadioGroup,
  Select,
  TextArea,
  localizedEnumToOptions,
} from "@gc-digital-talent/forms";
import type { FragmentType } from "@gc-digital-talent/graphql";
import {
  FlexibleWorkLocation,
  getFragment,
  graphql,
  WorkRegion,
} from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import {
  OperationalRequirements,
  errorMessages,
  getOperationalRequirement,
  ENUM_SORT_ORDER,
  sortLocalizedEnumOptions,
  narrowEnumType,
} from "@gc-digital-talent/i18n";

import useDirtyFields from "../../hooks/useDirtyFields";
import type { FormFieldProps } from "../../types";
import type { FormValues } from "./types";

const WorkPreferencesFormOptions_Fragment = graphql(/* GraphQL */ `
  fragment WorkPreferencesFormOptions on Query {
    workRegions: localizedEnumOptions(enumName: "WorkRegion") {
      ... on LocalizedWorkRegion {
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
    provinceOrTerritories: localizedEnumOptions(
      enumName: "ProvinceOrTerritory"
    ) {
      ... on LocalizedProvinceOrTerritory {
        value
        label {
          localized
        }
      }
    }
  }
`);

const FormFields = ({
  labels,
  optionsQuery,
}: FormFieldProps<
  FragmentType<typeof WorkPreferencesFormOptions_Fragment>
>) => {
  const intl = useIntl();
  const data = getFragment(WorkPreferencesFormOptions_Fragment, optionsQuery);
  useDirtyFields("work");

  const { clearErrors, getValues } = useFormContext<FormValues>();

  const selectedFlexibleWorkLocations = useWatch<
    FormValues,
    "flexibleWorkLocations"
  >({
    name: "flexibleWorkLocations",
  });

  const locationPreferencesRequired =
    selectedFlexibleWorkLocations?.includes(FlexibleWorkLocation.Onsite) ||
    selectedFlexibleWorkLocations?.includes(FlexibleWorkLocation.Hybrid);

  // taking the enum collection from the API request
  // turn them into options, append a content-below node
  const formOptionsWithContentBelow: CheckboxOption[] =
    sortLocalizedEnumOptions(
      ENUM_SORT_ORDER.FLEXIBLE_WORK_LOCATION,
      narrowEnumType(
        unpackMaybes(data?.flexibleWorkLocation),
        "FlexibleWorkLocation",
      ),
    ).map((loc) => {
      if (loc.value === FlexibleWorkLocation.Remote) {
        return {
          value: loc.value,
          label: loc.label.localized,
          contentBelow: intl.formatMessage({
            defaultMessage: "I'm willing to work 100% remotely.",
            id: "WoFBmk",
            description: "Checklist option explanatory note",
          }),
        };
      }
      if (loc.value === FlexibleWorkLocation.Hybrid) {
        return {
          value: loc.value,
          label: loc.label.localized,
          contentBelow: intl.formatMessage({
            defaultMessage:
              "I'm willing to work on-site at a department-designated location for a minimum of 4 days, with the rest being remote.",
            id: "KDcgMh",
            description: "Checklist option explanatory note",
          }),
        };
      }
      if (loc.value === FlexibleWorkLocation.Onsite) {
        return {
          value: loc.value,
          label: loc.label.localized,
          contentBelow: intl.formatMessage({
            defaultMessage:
              "I'm willing to work 100% on-site at a department-designated location.",
            id: "XNNBCv",
            description: "Checklist option explanatory note",
          }),
        };
      }
      return {
        value: loc.value,
        label: loc.label.localized,
      };
    });

  return (
    <div className="flex flex-col gap-6">
      <RadioGroup
        idPrefix="required-work-preferences"
        legend={labels.contractDuration}
        name="wouldAcceptTemporary"
        id="wouldAcceptTemporary"
        rules={{
          required: intl.formatMessage(errorMessages.required),
        }}
        items={[
          {
            value: "true",
            label: intl.formatMessage({
              defaultMessage:
                "Any duration (short term, long term, indeterminate)",
              id: "ohQoWa",
              description:
                "Label displayed on Work Preferences form for any duration option",
            }),
          },
          {
            value: "false",
            label: intl.formatMessage({
              defaultMessage: "Indeterminate (permanent only)",
              id: "aB5p3B",
              description:
                "Label displayed on Work Preferences form for indeterminate duration option.",
            }),
          },
        ]}
      />
      <Checklist
        idPrefix="optional-work-preferences"
        legend={labels.acceptedOperationalRequirements}
        name="acceptedOperationalRequirements"
        id="acceptedOperationalRequirements"
        items={OperationalRequirements.map((value) => ({
          value,
          label: intl.formatMessage(
            getOperationalRequirement(value, "firstPerson"),
          ),
        }))}
      />
      <Field.Fieldset className="flex flex-col gap-6">
        <Field.Legend className="mb-6 text-lg font-bold lg:text-xl">
          {labels.currentLocation}
        </Field.Legend>
        <Select
          id="currentProvince"
          name="currentProvince"
          label={labels.currentProvince}
          nullSelection={intl.formatMessage({
            defaultMessage: "Select a province or territory",
            id: "H1wLfA",
            description:
              "Placeholder displayed on the About Me form province or territory field.",
          })}
          options={localizedEnumToOptions(
            narrowEnumType(
              unpackMaybes(data?.provinceOrTerritories),
              "ProvinceOrTerritory",
            ),
            intl,
          )}
          rules={{
            required: intl.formatMessage(errorMessages.required),
          }}
        />
        <Input
          id="currentCity"
          name="currentCity"
          type="text"
          label={labels.currentCity}
          rules={{
            required: intl.formatMessage(errorMessages.required),
          }}
        />
      </Field.Fieldset>
      <Field.Fieldset className="flex flex-col gap-6">
        <Field.Legend className="mb-6 text-lg font-bold lg:text-xl">
          {intl.formatMessage({
            defaultMessage: "In-person work location preference",
            id: "Aip5WP",
            description: "Profile form header for preferences section",
          })}
        </Field.Legend>
        <p>
          {intl.formatMessage({
            defaultMessage:
              "Select the flexible work location options you're interested in. Keep in mind that most Government of Canada jobs are hybrid.",
            id: "ejzPh7",
            description:
              "Flexible work locations field label for work location preference form",
          })}
        </p>
        <Checklist
          idPrefix="work-location"
          legend={labels.flexibleWorkLocations}
          name="flexibleWorkLocations"
          id="flexibleWorkLocations"
          items={formOptionsWithContentBelow}
          rules={{
            required: intl.formatMessage(errorMessages.required),
            // clear stale required error if user unselects hybrid or onsite options
            onChange: () => {
              const locations = getValues("flexibleWorkLocations");
              if (
                !locations?.includes(FlexibleWorkLocation.Onsite) &&
                !locations?.includes(FlexibleWorkLocation.Hybrid)
              ) {
                clearErrors("locationPreferences");
              }
            },
          }}
        />
        <Checklist
          idPrefix="work-location"
          legend={labels.locationPreferences}
          name="locationPreferences"
          id="locationPreferences"
          items={localizedEnumToOptions(
            sortLocalizedEnumOptions(
              ENUM_SORT_ORDER.WORK_REGION,
              narrowEnumType(unpackMaybes(data?.workRegions), "WorkRegion"),
            ).filter(
              /* remove 'Telework' enum from checklist of options */
              (region) => !(region.value === WorkRegion.Telework),
            ),
            intl,
          )}
          rules={{
            required: locationPreferencesRequired
              ? intl.formatMessage(errorMessages.required)
              : undefined,
          }}
        />
        <p>{labels.locationExemptions}</p>
        <TextArea
          id="location-exemptions"
          label={labels.locationExclusions}
          name="locationExemptions"
          aria-describedby="location-exemption-description"
        />
      </Field.Fieldset>
    </div>
  );
};

export default FormFields;
