import PencilSquareIcon from "@heroicons/react/20/solid/PencilSquareIcon";
import { useState } from "react";
import type { SubmitHandler } from "react-hook-form";
import { useIntl } from "react-intl";
import { useMutation, useQuery } from "urql";

import type {
  FragmentType,
  UpdateTalentNominationGroupInput,
} from "@gc-digital-talent/graphql";
import {
  getFragment,
  graphql,
  TalentNominationGroupStatus,
} from "@gc-digital-talent/graphql";
import { localizedString, commonMessages } from "@gc-digital-talent/i18n";
import { toast } from "@gc-digital-talent/toast";
import type { StatusButtonProps } from "@gc-digital-talent/ui";
import {
  Dialog,
  Pending,
  ThrowNotFound,
  StatusButton,
} from "@gc-digital-talent/ui";

import NominationGroupEvaluationForm from "./components/NominationGroupEvaluationForm";
import type { FormValues } from "./form";
import { convertFormValuesToMutationInput } from "./form";
import { dialogMessages, formMessages } from "./messages";

const NominationGroupEvaluationDialog_Fragment = graphql(/** GraphQL */ `
  fragment NominationGroupEvaluationDialog on TalentNominationGroup {
    id
    status {
      value
      label {
        localized
      }
    }
    ...NominationGroupEvaluationForm
  }
`);

const NominationGroupEvaluationDialog_Query = graphql(/* GraphQL */ `
  query NominationGroupEvaluationDialogFormOptions {
    ...NominationGroupEvaluationFormOptions
  }
`);

const NominationGroupEvaluationDialog_Mutation = graphql(/* GraphQL */ `
  mutation NominationGroupEvaluationDialog_Mutation(
    $id: UUID!
    $talentNominationGroup: UpdateTalentNominationGroupInput!
  ) {
    updateTalentNominationGroup(
      id: $id
      talentNominationGroup: $talentNominationGroup
    ) {
      id
    }
  }
`);

const statusColorMap = new Map<
  TalentNominationGroupStatus,
  StatusButtonProps["color"]
>([
  [TalentNominationGroupStatus.InProgress, "primary"],
  [TalentNominationGroupStatus.Rejected, "error"],
  [TalentNominationGroupStatus.Approved, "success"],
  [TalentNominationGroupStatus.PartiallyApproved, "success"],
]);

interface NominationGroupEvaluationDialogProps {
  query: FragmentType<typeof NominationGroupEvaluationDialog_Fragment>;
}

const NominationGroupEvaluationDialog = ({
  query,
}: NominationGroupEvaluationDialogProps) => {
  const intl = useIntl();
  const [open, setOpen] = useState(false);
  const nominationGroup = getFragment(
    NominationGroupEvaluationDialog_Fragment,
    query,
  );

  const [{ data: queryData, fetching: queryFetching, error: queryError }] =
    useQuery({
      query: NominationGroupEvaluationDialog_Query,
      pause: !open,
    });

  const [{ fetching: mutationFetching }, executeMutation] = useMutation(
    NominationGroupEvaluationDialog_Mutation,
  );

  // run the mutation
  const updateTalentNominationGroup = async (
    id: string,
    talentNominationGroup: UpdateTalentNominationGroupInput,
  ) =>
    executeMutation({ id, talentNominationGroup }).then((result) => {
      if (result.data?.updateTalentNominationGroup?.id) {
        return Promise.resolve(result.data.updateTalentNominationGroup.id);
      }
      return Promise.reject(new Error(result.error?.toString()));
    });

  // handle the submit event
  const handleSubmit: SubmitHandler<FormValues> = async (
    formValues: FormValues,
  ) => {
    if (mutationFetching) return; // avoid multiple submits
    const mutationInput = convertFormValuesToMutationInput(formValues);
    await updateTalentNominationGroup(nominationGroup.id, mutationInput)
      .then(() => {
        toast.success(intl.formatMessage(formMessages.submissionSuccessful));
        setOpen(false);
      })
      .catch(() => {
        toast.error(intl.formatMessage(formMessages.submissionFailed));
      });
  };

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger>
        <StatusButton
          color={statusColorMap.get(
            nominationGroup?.status?.value ??
              TalentNominationGroupStatus.InProgress,
          )}
          icon={PencilSquareIcon}
          aria-label={intl.formatMessage(dialogMessages.title)}
          block
        >
          {localizedString(nominationGroup?.status?.label?.localized, {
            intl,
            fallback: intl.formatMessage(commonMessages.notProvided),
          })}
        </StatusButton>
      </Dialog.Trigger>
      <Dialog.Content>
        <Dialog.Header subtitle={intl.formatMessage(dialogMessages.subtitle)}>
          {intl.formatMessage(dialogMessages.title)}
        </Dialog.Header>
        <Dialog.Body>
          <Pending fetching={queryFetching} error={queryError} inline>
            {queryData ? (
              <NominationGroupEvaluationForm
                onSubmit={handleSubmit}
                talentNominationGroupQuery={nominationGroup}
                talentNominationGroupOptionsQuery={queryData}
              />
            ) : (
              <ThrowNotFound />
            )}
          </Pending>
        </Dialog.Body>
      </Dialog.Content>
    </Dialog.Root>
  );
};

export default NominationGroupEvaluationDialog;
