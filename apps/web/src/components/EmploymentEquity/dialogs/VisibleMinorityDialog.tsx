import { useState } from "react";
import { FormProvider, useForm, type SubmitHandler } from "react-hook-form";
import { useIntl } from "react-intl";

import { Checklist } from "@gc-digital-talent/forms";
import { formMessages } from "@gc-digital-talent/i18n";
import { Dialog, Notice } from "@gc-digital-talent/ui";

import type { EquityDialogProps } from "../types";
import DialogFooter from "./DialogFooter";
import UnderReview from "./UnderReview";

interface FormValues {
  isVisibleMinority: boolean;
}

const VisibleMinorityDialog = ({
  isAdded,
  onSave,
  children,
  disabled,
}: EquityDialogProps) => {
  const intl = useIntl();
  const [isOpen, setOpen] = useState<boolean>(false);
  const methods = useForm<FormValues>({
    defaultValues: {
      isVisibleMinority: isAdded,
    },
  });
  const { handleSubmit } = methods;

  const submitHandler: SubmitHandler<FormValues> = async (data: FormValues) => {
    await onSave(data.isVisibleMinority).then(() => setOpen(false));
  };

  return (
    <Dialog.Root open={isOpen} onOpenChange={setOpen}>
      <Dialog.Trigger>{children}</Dialog.Trigger>
      <Dialog.Content>
        <Dialog.Header>
          {intl.formatMessage(
            {
              defaultMessage: 'Add "{title}" to your profile',
              id: "OleLgS",
              description:
                "Heading for the add employment equity option to profile dialogs",
            },
            {
              title: intl.formatMessage({
                defaultMessage: "Members of visible minorities",
                id: "BbAuZH",
                description: "Title of Visible minority",
              }),
            },
          )}
        </Dialog.Header>
        <Dialog.Body>
          <UnderReview />
          <Notice.Root>
            <Notice.Content>
              {intl.formatMessage({
                defaultMessage:
                  "A person in a visible minority group in Canada is someone (other than an Indigenous person) who is non-Caucasian in race or non-white in colour, regardless of place of birth.",
                id: "NwAmEl",
                description: "Definition of Visible minority",
              })}
            </Notice.Content>
          </Notice.Root>
          <FormProvider {...methods}>
            <form onSubmit={handleSubmit(submitHandler)}>
              <div className="mt-6">
                <Checklist
                  idPrefix="isVisibleMinority"
                  id="isVisibleMinority"
                  name="isVisibleMinority"
                  legend={intl.formatMessage(formMessages.identifyAs)}
                  trackUnsaved={false}
                  items={[
                    {
                      value: "true",
                      label: intl.formatMessage({
                        defaultMessage: "a member of a visible minority.",
                        id: "VlI6x0",
                        description:
                          "Statement for when someone indicates they are a visible minority",
                      }),
                    },
                  ]}
                />
              </div>
              <Dialog.Footer>
                <DialogFooter disabled={disabled} />
              </Dialog.Footer>
            </form>
          </FormProvider>
        </Dialog.Body>
      </Dialog.Content>
    </Dialog.Root>
  );
};

export default VisibleMinorityDialog;
