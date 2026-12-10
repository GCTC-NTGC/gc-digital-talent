import { useIntl } from "react-intl";

import {
  Checklist,
  Input,
  localizedEnumToOptions,
  RichTextInput,
  Select,
} from "@gc-digital-talent/forms";
import type { FragmentType } from "@gc-digital-talent/graphql";
import {
  DepartmentSize,
  getFragment,
  graphql,
} from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import {
  commonMessages,
  errorMessages,
  uiMessages,
  narrowEnumType,
} from "@gc-digital-talent/i18n";

import labels from "./labels";
import { TEXT_AREA_MAX_WORDS_EN, TEXT_AREA_MAX_WORDS_FR } from "./utils";

export const DepartmentFormOptions_Fragment = graphql(/* GraphQL */ `
  fragment DepartmentFormOptions on Query {
    departmentSize: localizedEnumOptions(enumName: "DepartmentSize") {
      ... on LocalizedDepartmentSize {
        value
        label {
          localized
        }
      }
    }
  }
`);

interface FormFieldsProps {
  optionsQuery?: FragmentType<typeof DepartmentFormOptions_Fragment>;
}

const FormFields = ({ optionsQuery }: FormFieldsProps) => {
  const intl = useIntl();
  const options = getFragment(DepartmentFormOptions_Fragment, optionsQuery);

  return (
    <div className="grid gap-6 xs:grid-cols-2">
      <Input
        id="name_en"
        name="name.en"
        autoComplete="off"
        label={intl.formatMessage(commonMessages.name)}
        appendLanguageToLabel={"en"}
        type="text"
        rules={{
          required: intl.formatMessage(errorMessages.required),
        }}
      />
      <Input
        id="name_fr"
        name="name.fr"
        autoComplete="off"
        label={intl.formatMessage(commonMessages.name)}
        appendLanguageToLabel={"fr"}
        type="text"
        rules={{
          required: intl.formatMessage(errorMessages.required),
        }}
      />
      <Input
        id="departmentNumber"
        name="departmentNumber"
        label={intl.formatMessage(labels.departmentNumber)}
        type="number"
        min="0"
        rules={{
          required: intl.formatMessage(errorMessages.required),
        }}
      />
      <Input
        id="orgIdentifier"
        name="orgIdentifier"
        label={intl.formatMessage(labels.orgIdentifier)}
        type="number"
        rules={{
          required: intl.formatMessage(errorMessages.required),
        }}
        min="0"
      />
      <Checklist
        idPrefix="departmentType"
        id="departmentType"
        name="departmentType"
        legend={intl.formatMessage(labels.departmentType)}
        items={[
          {
            value: "isCorePublicAdministration",
            label: intl.formatMessage(labels.corePublicAdmin),
          },
          {
            value: "isCentralAgency",
            label: intl.formatMessage(labels.centralAgency),
          },
          {
            value: "isScience",
            label: intl.formatMessage(labels.science),
          },
          {
            value: "isRegulatory",
            label: intl.formatMessage(labels.regulatory),
          },
        ]}
      />
      <Select
        id="size"
        name="size"
        label={intl.formatMessage(labels.departmentSize)}
        nullSelection={intl.formatMessage(uiMessages.nullSelectionOption)}
        rules={{ required: intl.formatMessage(errorMessages.required) }}
        doNotSort
        options={localizedEnumToOptions(
          narrowEnumType(
            unpackMaybes(options?.departmentSize),
            "DepartmentSize",
          ),
          intl,
          [
            DepartmentSize.Micro,
            DepartmentSize.Small,
            DepartmentSize.Medium,
            DepartmentSize.Large,
          ],
        )}
      />
      <RichTextInput
        id="areaOfSelection.en"
        label={intl.formatMessage(labels.areaOfSelection)}
        appendLanguageToLabel={"en"}
        name="areaOfSelection.en"
        wordLimit={TEXT_AREA_MAX_WORDS_EN}
        rules={{ required: intl.formatMessage(errorMessages.required) }}
      />
      <RichTextInput
        id="areaOfSelection.fr"
        label={intl.formatMessage(labels.areaOfSelection)}
        appendLanguageToLabel={"fr"}
        name="areaOfSelection.fr"
        wordLimit={TEXT_AREA_MAX_WORDS_FR}
        rules={{ required: intl.formatMessage(errorMessages.required) }}
      />
    </div>
  );
};

export default FormFields;
