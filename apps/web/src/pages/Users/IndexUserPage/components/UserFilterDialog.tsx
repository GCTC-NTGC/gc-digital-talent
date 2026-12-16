import { useIntl } from "react-intl";
import type { OperationContext } from "urql";
import { useQuery } from "urql";

import {
  Checklist,
  Combobox,
  Select,
  enumToOptions,
} from "@gc-digital-talent/forms";
import type {
  EmployeeVerification,
  FlexibleWorkLocation,
  LanguageAbility,
  OperationalRequirement,
} from "@gc-digital-talent/graphql";
import { graphql, WorkRegion } from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import type { TEmploymentDuration } from "@gc-digital-talent/i18n";
import {
  localizedString,
  ENUM_SORT_ORDER,
  EmploymentDuration,
  commonMessages,
  getEmploymentDuration,
  narrowEnumType,
  navigationMessages,
  sortLocalizedEnumOptions,
} from "@gc-digital-talent/i18n";
import { Heading } from "@gc-digital-talent/ui";

import type { CommonFilterDialogProps } from "~/components/FilterDialog/FilterDialog";
import FilterDialog from "~/components/FilterDialog/FilterDialog";
import PoolFilterInput from "~/components/PoolFilterInput/PoolFilterInput";
import adminMessages from "~/messages/adminMessages";

import ROLES_TO_HIDE_USERS_TABLE from "./constants";

export const OTHER_FILTER = {
  PROFILE_COMPLETE: "profileComplete",
  TRASHED: "trashed",
} as const;

type ObjectValues<T> = T[keyof T];
export type OtherFilter = ObjectValues<typeof OTHER_FILTER>;

export interface FormValues {
  pools: string[];
  languageAbility?: LanguageAbility | "";
  operationalRequirement: OperationalRequirement[];
  workRegion: WorkRegion[];
  flexibleWorkLocations: FlexibleWorkLocation[];
  employmentDuration?: TEmploymentDuration | "";
  skills: string[];
  govEmployee: EmployeeVerification[];
  roles: string[];
  otherFilters: OtherFilter[];
}

const context: Partial<OperationContext> = {
  additionalTypenames: ["Skill", "SkillFamily"], // This lets urql know when to invalidate cache if request returns empty list. https://formidable.com/open-source/urql/docs/basics/document-caching/#document-cache-gotchas
  requestPolicy: "cache-first", // The list of skills will rarely change, so we override default request policy to avoid unnecessary cache updates.
};

const UserFilterData_Query = graphql(/* GraphQL */ `
  query UserFilterData {
    skills {
      id
      name {
        localized
      }
    }
    roles {
      id
      name
      displayName {
        localized
      }
    }
    flexibleWorkLocations: localizedEnumOptions(
      enumName: "FlexibleWorkLocation"
    ) {
      ... on LocalizedFlexibleWorkLocation {
        value
        label {
          localized
        }
      }
    }
    languageAbilities: localizedEnumOptions(enumName: "LanguageAbility") {
      ... on LocalizedLanguageAbility {
        value
        label {
          localized
        }
      }
    }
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
    workRegions: localizedEnumOptions(enumName: "WorkRegion") {
      ... on LocalizedWorkRegion {
        value
        label {
          localized
        }
      }
    }
    employeeVerifications: localizedEnumOptions(
      enumName: "EmployeeVerification"
    ) {
      ... on LocalizedEmployeeVerification {
        value
        label {
          localized
        }
      }
    }
  }
`);

type UserFilterDialogProps = CommonFilterDialogProps<FormValues>;

const UserFilterDialog = ({
  onSubmit,
  resetValues,
  initialValues,
}: UserFilterDialogProps) => {
  const intl = useIntl();
  const notAvailable = intl.formatMessage(commonMessages.notAvailable);

  const [{ data, fetching }] = useQuery({
    query: UserFilterData_Query,
    context,
  });

  return (
    <FilterDialog<FormValues>
      options={{ defaultValues: initialValues }}
      {...{ onSubmit, resetValues }}
    >
      <Heading rank="h3" size="h5" className="mt-0 mb-6 font-bold">
        {intl.formatMessage({
          defaultMessage: "Process filters",
          id: "+dlRCu",
          description:
            "Heading for filters associated with a candidates process",
        })}
      </Heading>
      <PoolFilterInput />

      <Heading rank="h3" size="h5" className="mt-12 mb-6 font-bold">
        {intl.formatMessage({
          defaultMessage: "Profile filters",
          id: "WqxVxb",
          description:
            "Heading for filters associated with a candidates profile",
        })}
      </Heading>
      <div className="mb-6 grid gap-6 xs:grid-cols-2">
        <Select
          id="languageAbility"
          name="languageAbility"
          enableNull
          nullSelection={intl.formatMessage(commonMessages.anyLanguage)}
          label={intl.formatMessage(commonMessages.workingLanguageAbility)}
          options={narrowEnumType(
            unpackMaybes(data?.languageAbilities),
            "LanguageAbility",
          ).map((languageAbility) => ({
            value: languageAbility.value,
            label: localizedString(languageAbility.label?.localized, {
              intl,
              fallback: notAvailable,
            }),
          }))}
        />
        <Select
          id="employmentDuration"
          name="employmentDuration"
          enableNull
          nullSelection={intl.formatMessage({
            defaultMessage: "Any duration",
            id: "Swq+OD",
            description: "Option label for allowing any employment duration",
          })}
          label={intl.formatMessage({
            defaultMessage: "Duration preferences",
            id: "2ingb6",
            description: "Label for the employment duration field",
          })}
          options={enumToOptions(EmploymentDuration).map(({ value }) => ({
            value,
            label: intl.formatMessage(getEmploymentDuration(value, "short")),
          }))}
        />
        <Checklist
          idPrefix="flexibleWorkLocations"
          name="flexibleWorkLocations"
          legend={intl.formatMessage(navigationMessages.flexibleWorkLocations)}
          items={sortLocalizedEnumOptions(
            ENUM_SORT_ORDER.FLEXIBLE_WORK_LOCATION,
            narrowEnumType(
              unpackMaybes(data?.flexibleWorkLocations),
              "FlexibleWorkLocation",
            ),
          ).map((flexibleWorkLocation) => ({
            value: flexibleWorkLocation.value,
            label: localizedString(flexibleWorkLocation.label?.localized, {
              intl,
              fallback: notAvailable,
            }),
          }))}
        />
        <Checklist
          idPrefix="workRegion"
          name="workRegion"
          legend={intl.formatMessage(navigationMessages.workLocation)}
          items={sortLocalizedEnumOptions(
            ENUM_SORT_ORDER.WORK_REGION,
            narrowEnumType(unpackMaybes(data?.workRegions), "WorkRegion"),
          )
            /* remove 'Telework' enum from checklist of options */
            .filter((workRegion) => workRegion.value !== WorkRegion.Telework)
            .map((workRegion) => ({
              value: workRegion.value,
              label: localizedString(workRegion.label?.localized, {
                intl,
                fallback: notAvailable,
              }),
            }))}
        />
      </div>

      <div className="flex flex-col gap-y-6">
        <Checklist
          idPrefix="operationalRequirement"
          name="operationalRequirement"
          legend={intl.formatMessage(navigationMessages.workPreferences)}
          items={narrowEnumType(
            unpackMaybes(data?.operationalRequirements),
            "OperationalRequirement",
          ).map((operationalRequirement) => ({
            value: operationalRequirement.value,
            label: localizedString(operationalRequirement.label?.localized, {
              intl,
              fallback: notAvailable,
            }),
          }))}
        />
        <Checklist
          idPrefix="govEmployee"
          name="govEmployee"
          legend={intl.formatMessage(commonMessages.governmentEmployee)}
          items={narrowEnumType(
            unpackMaybes(data?.employeeVerifications),
            "EmployeeVerification",
          ).map((opt) => ({
            value: opt.value,
            label: localizedString(opt.label?.localized, {
              intl,
              fallback: notAvailable,
            }),
          }))}
        />
        <Combobox
          id="skills"
          name="skills"
          {...{ fetching }}
          isMulti
          label={intl.formatMessage(adminMessages.skills)}
          options={unpackMaybes(data?.skills).map(({ id, name }) => ({
            value: id,
            label: localizedString(name.localized, {
              intl,
              fallback: notAvailable,
            }),
          }))}
        />
      </div>

      <Heading rank="h3" size="h5" className="mt-12 mb-6 font-bold">
        {intl.formatMessage({
          defaultMessage: "Advanced filters",
          id: "eozWFc",
          description: "Title for the additional filters",
        })}
      </Heading>

      <div className="grid items-start gap-6 xs:grid-cols-2">
        <Checklist
          idPrefix="roles"
          name="roles"
          legend={intl.formatMessage(adminMessages.rolesAndPermissions)}
          items={unpackMaybes(data?.roles)
            .filter((role) => !ROLES_TO_HIDE_USERS_TABLE.includes(role.name))
            .map((role) => ({
              value: role.id,
              label: localizedString(role.displayName?.localized, {
                intl,
                fallback: notAvailable,
              }),
            }))}
        />
        <Checklist
          idPrefix="otherFilters"
          name="otherFilters"
          legend={intl.formatMessage({
            defaultMessage: "Other filters",
            id: "dyIyt6",
            description: "Legend for uncategorized filters",
          })}
          items={[
            {
              value: OTHER_FILTER.PROFILE_COMPLETE,
              label: intl.formatMessage({
                defaultMessage: "Profile complete",
                id: "h7IJnu",
                description: "Label for the profile complete field",
              }),
            },
            {
              value: OTHER_FILTER.TRASHED,
              label: intl.formatMessage(commonMessages.deleted),
            },
          ]}
        />
      </div>
    </FilterDialog>
  );
};

export default UserFilterDialog;
