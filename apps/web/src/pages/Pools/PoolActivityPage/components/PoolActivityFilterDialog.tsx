import { useWatch } from "react-hook-form";
import { defineMessage, useIntl } from "react-intl";
import { useQuery } from "urql";

import { Combobox, DateInput } from "@gc-digital-talent/forms";
import type { ActivityEvent } from "@gc-digital-talent/graphql";
import { graphql } from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import {
  localizedString,
  commonMessages,
  errorMessages,
  narrowEnumType,
} from "@gc-digital-talent/i18n";
import { Heading } from "@gc-digital-talent/ui";

import type { CommonFilterDialogProps } from "~/components/FilterDialog/FilterDialog";
import FilterDialog from "~/components/FilterDialog/FilterDialog";

import AssessmentMembersFilterInput from "./AssessmentMembersFilterInput";
import CandidatesFilterInput from "./CandidatesFilterInput";

export interface FormValues {
  from?: string | null;
  to?: string | null;
  causers?: string[];
  candidates?: string[];
  events?: ActivityEvent[];
}

const fromLabel = defineMessage({
  defaultMessage: "from date",
  id: "gkMife",
  description: "Label for a start date input in a range",
});

const EndDateInput = () => {
  const intl = useIntl();
  const from = useWatch<FormValues>({ name: "from" });

  return (
    <DateInput
      name="to"
      id="to"
      legend={intl.formatMessage({
        defaultMessage: "To",
        id: "w265XR",
        description: "Label for an end date input in a range",
      })}
      rules={{
        min: {
          value: from ? String(from) : "",
          message: intl.formatMessage(errorMessages.minDateLabel, {
            label: intl.formatMessage(fromLabel),
          }),
        },
      }}
    />
  );
};

const PoolActivityFilterData_Query = graphql(/** GraphQL */ `
  query PoolActivityFilterData {
    activityEvents: localizedEnumOptions(enumName: "ActivityEvent") {
      ... on LocalizedActivityEvent {
        value
        label {
          localized
        }
      }
    }
  }
`);

type PoolActivityFilterDialogProps = CommonFilterDialogProps<FormValues>;

const PoolActivityFilterDialog = ({
  onSubmit,
  resetValues,
  initialValues,
}: PoolActivityFilterDialogProps) => {
  const intl = useIntl();

  const notAvailable = intl.formatMessage(commonMessages.notAvailable);

  const [{ data }] = useQuery({
    query: PoolActivityFilterData_Query,
  });

  return (
    <FilterDialog<FormValues>
      options={{ defaultValues: initialValues }}
      {...{ onSubmit, resetValues }}
      subtitle={intl.formatMessage({
        defaultMessage:
          "Narrow down the activity log results by using the following filters.",
        id: "Ga0bmb",
        description: "Subtitle for activity log filter dialog",
      })}
    >
      <AssessmentMembersFilterInput />
      <Heading rank="h3" size="h5" className="mt-12 mb-6 font-bold">
        {intl.formatMessage({
          defaultMessage: "Date range",
          id: "kTCdxh",
          description: "Heading for a start and end date",
        })}
      </Heading>
      <div className="grid gap-6 sm:grid-cols-2">
        <DateInput
          name="from"
          id="from"
          legend={intl.formatMessage({
            defaultMessage: "From",
            id: "JG1ssQ",
            description: "Label for a start date input in a range",
          })}
        />
        <EndDateInput />
      </div>
      <Heading rank="h3" size="h5" className="mt-12 mb-6 font-bold">
        {intl.formatMessage({
          defaultMessage: "Candidate details",
          id: "sty2no",
          description: "Heading for filters directly related to the candidates",
        })}
      </Heading>
      <CandidatesFilterInput />
      <Heading rank="h3" size="h5" className="mt-12 mb-6 font-bold">
        {intl.formatMessage({
          defaultMessage: "Process details",
          id: "XQCxDQ",
          description: "Heading for filters directly related to the process",
        })}
      </Heading>
      <Combobox
        id="events"
        name="events"
        isMulti
        label={intl.formatMessage({
          defaultMessage: "Action",
          id: "9zjyN4",
          description: "Label for the action filter for activity log",
        })}
        options={narrowEnumType(
          unpackMaybes(data?.activityEvents),
          "ActivityEvent",
        ).map((activityEvent) => ({
          value: activityEvent.value,
          label: localizedString(activityEvent.label.localized, {
            intl,
            fallback: notAvailable,
          }),
        }))}
      />
    </FilterDialog>
  );
};

export default PoolActivityFilterDialog;
