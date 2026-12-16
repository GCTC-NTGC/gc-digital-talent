import { useIntl, type IntlShape } from "react-intl";
import { gql, useQuery } from "urql";

import { BasicForm, Select } from "@gc-digital-talent/forms";
import type {
  ChangeTrackedUserStatusQuery,
  TalentRequestTrackedUserNotReferredReason,
  TalentRequestTrackedUserNotSelectedReason,
} from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import {
  localizedString,
  errorMessages,
  formMessages,
  uiMessages,
  narrowEnumType,
} from "@gc-digital-talent/i18n";
import { Button, Dialog } from "@gc-digital-talent/ui";

import type { StatusReasonType } from "../../types";

const labels = (intl: IntlShape) => ({
  notReferredReason: intl.formatMessage({
    defaultMessage: "Not referred reason",
    id: "pIbTze",
    description: "Label for the not referred reason select field",
  }),
  notSelectedReason: intl.formatMessage({
    defaultMessage: "Not selected reason",
    id: "s8WaQk",
    description: "Label for the not selected reason select field",
  }),
});

export const ChangeTrackedUserStatus_Query = gql`
  query ChangeTrackedUserStatus {
    notReferredReasons: localizedEnumOptions(
      enumName: "TalentRequestTrackedUserNotReferredReason"
    ) {
      ... on LocalizedTalentRequestTrackedUserNotReferredReason {
        value
        label {
          localized
        }
      }
    }
    notSelectedReasons: localizedEnumOptions(
      enumName: "TalentRequestTrackedUserNotSelectedReason"
    ) {
      ... on LocalizedTalentRequestTrackedUserNotSelectedReason {
        value
        label {
          localized
        }
      }
    }
  }
`;

interface FormValues {
  reason:
    | TalentRequestTrackedUserNotReferredReason
    | TalentRequestTrackedUserNotSelectedReason;
}

interface ChangeStatusFormProps {
  reasonType: StatusReasonType;
  onUpdate: (
    reason:
      | TalentRequestTrackedUserNotReferredReason
      | TalentRequestTrackedUserNotSelectedReason,
  ) => Promise<void>;
  onCancel: () => void;
}

const ChangeStatusForm = ({
  reasonType,
  onUpdate,
  onCancel,
}: ChangeStatusFormProps) => {
  const intl = useIntl();
  const [{ data }] = useQuery<ChangeTrackedUserStatusQuery>({
    query: ChangeTrackedUserStatus_Query,
  });
  const isNotSelected = reasonType === "notSelected";
  const formLabels = labels(intl);
  const reasonLabel = isNotSelected
    ? formLabels.notSelectedReason
    : formLabels.notReferredReason;
  const reasons = isNotSelected
    ? (narrowEnumType(
        unpackMaybes(data?.notSelectedReasons),
        "TalentRequestTrackedUserNotSelectedReason",
      ) ?? [])
    : (narrowEnumType(
        unpackMaybes(data?.notReferredReasons),
        "TalentRequestTrackedUserNotReferredReason",
      ) ?? []);
  const reasonOptions = reasons.map((reason) => ({
    value: reason.value,
    label: localizedString(reason.label?.localized, {
      intl,
      fallback: reason.value,
    }),
  }));

  const handleSubmit = (values: FormValues) => {
    return onUpdate(values.reason);
  };

  return (
    <BasicForm labels={formLabels} onSubmit={handleSubmit}>
      <Select
        id="reason"
        name="reason"
        label={reasonLabel}
        nullSelection={intl.formatMessage(uiMessages.nullSelectionOption)}
        rules={{ required: intl.formatMessage(errorMessages.required) }}
        options={reasonOptions}
      />
      <Dialog.Footer>
        <Button type="submit" color="primary">
          {intl.formatMessage(formMessages.saveChanges)}
        </Button>
        <Dialog.Close>
          <Button
            type="button"
            mode="inline"
            color="warning"
            onClick={onCancel}
          >
            {intl.formatMessage(formMessages.cancelGoBack)}
          </Button>
        </Dialog.Close>
      </Dialog.Footer>
    </BasicForm>
  );
};

export default ChangeStatusForm;
