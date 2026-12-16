import XMarkIcon from "@heroicons/react/24/outline/XMarkIcon";
import { FormProvider, useForm } from "react-hook-form";
import { useIntl } from "react-intl";
import { useMutation, useQuery } from "urql";

import { Select } from "@gc-digital-talent/forms";
import {
  graphql,
  type TalentRequestTrackedUserNotSelectedReason,
} from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import {
  localizedString,
  commonMessages,
  errorMessages,
  formMessages,
  uiMessages,
  narrowEnumType,
} from "@gc-digital-talent/i18n";
import { toast } from "@gc-digital-talent/toast";
import { Button, Dialog } from "@gc-digital-talent/ui";

import talentRequestMessages from "~/messages/talentRequestMessages";

import { type StatusDialogProps, trackedUsersMutationContext } from "./shared";
import StatusDialogLayout from "./StatusDialogLayout";

const InboxNotSelectReasons_Query = graphql(/* GraphQL */ `
  query InboxNotSelectReasons {
    reasons: localizedEnumOptions(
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
`);

const InboxNotSelectTrackedUsers_Mutation = graphql(/* GraphQL */ `
  mutation InboxNotSelectTrackedUsers(
    $ids: [UUID!]!
    $notSelectedReason: TalentRequestTrackedUserNotSelectedReason!
  ) {
    updateTrackedUsersNotSelected(
      ids: $ids
      notSelectedReason: $notSelectedReason
    ) {
      id
    }
  }
`);

interface NotSelectFormValues {
  reason: TalentRequestTrackedUserNotSelectedReason;
}

const NotSelectTrackedUsersDialog = ({
  open,
  onOpenChange,
  selectedIds,
  onCompleted,
  onCloseAutoFocus,
}: StatusDialogProps) => {
  const intl = useIntl();
  const methods = useForm<NotSelectFormValues>();
  const [{ data }] = useQuery({ query: InboxNotSelectReasons_Query });
  const [, executeMutation] = useMutation(InboxNotSelectTrackedUsers_Mutation);

  const reasonLabel = intl.formatMessage({
    defaultMessage: "Not selected reason",
    id: "s8WaQk",
    description: "Label for the not selected reason select field",
  });
  const reasonOptions = narrowEnumType(
    unpackMaybes(data?.reasons),
    "TalentRequestTrackedUserNotSelectedReason",
  ).map((reason) => ({
    value: reason.value,
    label: localizedString(reason.label?.localized, {
      intl,
      fallback: reason.value,
    }),
  }));

  const handleSubmitNotSelected = async (values: NotSelectFormValues) => {
    const result = await executeMutation(
      { ids: selectedIds, notSelectedReason: values.reason },
      trackedUsersMutationContext,
    );
    if (
      result.error ||
      !(result.data?.updateTrackedUsersNotSelected?.length ?? 0)
    ) {
      toast.error(intl.formatMessage(talentRequestMessages.updateError));
      return;
    }
    toast.success(intl.formatMessage(talentRequestMessages.updateSuccess));
    onCompleted();
  };

  return (
    <StatusDialogLayout
      open={open}
      onOpenChange={onOpenChange}
      icon={XMarkIcon}
      statusLabel={intl.formatMessage(commonMessages.notSelected)}
      selectedCount={selectedIds.length}
      onCloseAutoFocus={onCloseAutoFocus}
    >
      <FormProvider {...methods}>
        <form onSubmit={methods.handleSubmit(handleSubmitNotSelected)}>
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
              <Button type="button" mode="inline" color="warning">
                {intl.formatMessage(formMessages.cancelGoBack)}
              </Button>
            </Dialog.Close>
          </Dialog.Footer>
        </form>
      </FormProvider>
    </StatusDialogLayout>
  );
};

export default NotSelectTrackedUsersDialog;
