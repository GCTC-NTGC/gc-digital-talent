import { useState, type ChangeEventHandler, type ReactNode } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { useIntl } from "react-intl";
import { useMutation } from "urql";

import {
  type FragmentType,
  getFragment,
  graphql,
} from "@gc-digital-talent/graphql";
import { localizedString, commonMessages } from "@gc-digital-talent/i18n";
import { toast } from "@gc-digital-talent/toast";
import { Button, Dialog } from "@gc-digital-talent/ui";

import { getFullNameLabel } from "~/utils/nameUtils";

import ReferralDialogFooter from "./ReferralDialogFooter";
import ReferralDialogHeader from "./ReferralDialogHeader";
import ReferralFormFields, {
  type FormValues,
  type TalentRequestReferralDialogOptions,
} from "./ReferralFormFields";
import ReferralHistory from "./ReferralHistory";
import ReferralMatchingSources from "./ReferralMatchingSources";

const UpdateTalentRequestTrackedUser_Mutation = graphql(/* GraphQL */ `
  mutation UpdateTalentRequestTrackedUser(
    $id: UUID!
    $input: UpdateTalentRequestTrackedUserInput!
  ) {
    updateTalentRequestTrackedUser(id: $id, input: $input) {
      id
      referralDecision {
        value
      }
      selectionDecision {
        value
      }
      notReferredReason {
        value
      }
      notSelectedReason {
        value
      }
    }
  }
`);

export const TalentRequestEditReferralDialog_Fragment = graphql(/* GraphQL */ `
  fragment TalentRequestEditReferralDialog on TalentRequestTrackedUser {
    id
    referralDecision {
      value
    }
    selectionDecision {
      value
    }
    notReferredReason {
      value
    }
    notSelectedReason {
      value
    }
    sources {
      value
      label {
        localized
      }
    }
    matchingQualifiedInPoolSources {
      ...ReferralMatchingPoolSource
    }
    matchingAdvancementSources {
      ...ReferralMatchingAdvancementSource
    }
    matchingLateralMovementSources {
      ...ReferralMatchingLateralMovementSource
    }
    referralSummary {
      ...ReferralHistory
    }
    user {
      id
      firstName
      lastName
    }
  }
`);

interface TalentRequestEditReferralDialogProps {
  query: FragmentType<typeof TalentRequestEditReferralDialog_Fragment>;
  optionsQuery?: TalentRequestReferralDialogOptions;
  trigger?: ReactNode;
  defaultOpen?: boolean;
  onCompleted?: () => void;
}

const TalentRequestEditReferralDialog = ({
  query,
  optionsQuery,
  trigger,
  defaultOpen = false,
  onCompleted,
}: TalentRequestEditReferralDialogProps) => {
  const intl = useIntl();
  const [isOpen, setOpen] = useState(defaultOpen);
  const trackedUser = getFragment(
    TalentRequestEditReferralDialog_Fragment,
    query,
  );
  const [{ fetching }, executeMutation] = useMutation(
    UpdateTalentRequestTrackedUser_Mutation,
  );

  const userName = getFullNameLabel(
    trackedUser.user.firstName,
    trackedUser.user.lastName,
    intl,
  );

  const notAvailable = intl.formatMessage(commonMessages.notAvailable);
  const sourceLabels = trackedUser.sources.map((source) =>
    localizedString(source.label.localized, { intl, fallback: notAvailable }),
  );

  const methods = useForm<FormValues>({
    defaultValues: {
      referralDecision: trackedUser.referralDecision?.value ?? undefined,
      notReferredReason: trackedUser.notReferredReason?.value ?? null,
      selectionDecision: trackedUser.selectionDecision?.value ?? null,
      notSelectedReason: trackedUser.notSelectedReason?.value ?? null,
    },
  });

  const handleFormChange: ChangeEventHandler<HTMLFormElement> = (e) => {
    if (e.target.name === "referralDecision") {
      const config = { shouldValidate: true, shouldDirty: true };
      methods.setValue("notReferredReason", null, config);
      methods.setValue("selectionDecision", null, config);
      methods.setValue("notSelectedReason", null, config);
    }
    if (e.target.name === "selectionDecision") {
      methods.setValue("notSelectedReason", null, {
        shouldValidate: true,
        shouldDirty: true,
      });
    }
  };

  const handleSubmit = async (values: FormValues) => {
    if (fetching) return;

    await executeMutation({
      id: trackedUser.id,
      input: {
        referralDecision: values.referralDecision,
        notReferredReason: values.notReferredReason,
        selectionDecision: values.selectionDecision,
        notSelectedReason: values.notSelectedReason,
      },
    })
      .then((res) => {
        if (res.error || !res.data?.updateTalentRequestTrackedUser?.id) {
          throw new Error();
        }
        toast.success(
          intl.formatMessage({
            defaultMessage: "Referral decision updated.",
            id: "fHSoZb",
            description:
              "Success message after updating a tracked user referral decision",
          }),
        );
        methods.reset(values);
        setOpen(false);
        onCompleted?.();
      })
      .catch(() =>
        toast.error(
          intl.formatMessage({
            defaultMessage: "Error: Failed to update referral decision",
            id: "zdEnPY",
            description:
              "Error message when updating a tracked user referral decision fails",
          }),
        ),
      );
  };

  return (
    <Dialog.Root open={isOpen} onOpenChange={setOpen}>
      <Dialog.Trigger>
        {trigger ?? <Button mode="text">{userName}</Button>}
      </Dialog.Trigger>
      <Dialog.Content>
        <ReferralDialogHeader userName={userName} />
        <Dialog.Body>
          <ReferralMatchingSources
            sourceLabels={sourceLabels}
            matchingPoolSources={trackedUser.matchingQualifiedInPoolSources}
            matchingAdvancementSources={trackedUser.matchingAdvancementSources}
            matchingLateralMovementSources={
              trackedUser.matchingLateralMovementSources
            }
          />
          <ReferralHistory query={trackedUser.referralSummary} />
          <FormProvider {...methods}>
            <form
              onSubmit={methods.handleSubmit(handleSubmit)}
              onChange={handleFormChange}
            >
              <ReferralFormFields
                optionsQuery={optionsQuery}
                showSelectionDecision
              />
              <ReferralDialogFooter
                fetching={fetching}
                userId={trackedUser.user.id}
              />
            </form>
          </FormProvider>
        </Dialog.Body>
      </Dialog.Content>
    </Dialog.Root>
  );
};

export default TalentRequestEditReferralDialog;
