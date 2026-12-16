import ArchiveBoxIcon from "@heroicons/react/24/outline/ArchiveBoxIcon";
import { FormProvider, useForm } from "react-hook-form";
import { useIntl } from "react-intl";
import { useMutation, useQuery } from "urql";

import { Select } from "@gc-digital-talent/forms";
import {
  graphql,
  type TalentRequestTrackedUserNotReferredReason,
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

const InboxNotReferReasons_Query = graphql(/* GraphQL */ `
  query InboxNotReferReasons {
    reasons: localizedEnumOptions(
      enumName: "TalentRequestTrackedUserNotReferredReason"
    ) {
      ... on LocalizedTalentRequestTrackedUserNotReferredReason {
        value
        label {
          localized
        }
      }
    }
  }
`);

const InboxNotReferTrackedUsers_Mutation = graphql(/* GraphQL */ `
  mutation InboxNotReferTrackedUsers(
    $ids: [UUID!]!
    $notReferredReason: TalentRequestTrackedUserNotReferredReason!
  ) {
    updateTrackedUsersNotReferred(
      ids: $ids
      notReferredReason: $notReferredReason
    ) {
      id
    }
  }
`);

interface NotReferFormValues {
  reason: TalentRequestTrackedUserNotReferredReason;
}

const NotReferTrackedUsersDialog = ({
  open,
  onOpenChange,
  selectedIds,
  onCompleted,
  onCloseAutoFocus,
}: StatusDialogProps) => {
  const intl = useIntl();
  const methods = useForm<NotReferFormValues>();
  const [{ data }] = useQuery({ query: InboxNotReferReasons_Query });
  const [, executeMutation] = useMutation(InboxNotReferTrackedUsers_Mutation);

  const reasonLabel = intl.formatMessage({
    defaultMessage: "Not referred reason",
    id: "pIbTze",
    description: "Label for the not referred reason select field",
  });
  const reasonOptions = narrowEnumType(
    unpackMaybes(data?.reasons),
    "TalentRequestTrackedUserNotReferredReason",
  ).map((reason) => ({
    value: reason.value,
    label: localizedString(reason.label?.localized, {
      intl,
      fallback: reason.value,
    }),
  }));

  const handleSubmitNotReferred = async (values: NotReferFormValues) => {
    const result = await executeMutation(
      { ids: selectedIds, notReferredReason: values.reason },
      trackedUsersMutationContext,
    );
    if (
      result.error ||
      !(result.data?.updateTrackedUsersNotReferred?.length ?? 0)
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
      icon={ArchiveBoxIcon}
      statusLabel={intl.formatMessage(commonMessages.notReferred)}
      selectedCount={selectedIds.length}
      onCloseAutoFocus={onCloseAutoFocus}
    >
      <FormProvider {...methods}>
        <form onSubmit={methods.handleSubmit(handleSubmitNotReferred)}>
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

export default NotReferTrackedUsersDialog;
