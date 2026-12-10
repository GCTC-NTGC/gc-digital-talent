import { useState } from "react";
import { FormProvider, useForm, type SubmitHandler } from "react-hook-form";
import { useIntl } from "react-intl";

import { Checklist } from "@gc-digital-talent/forms";
import { formMessages } from "@gc-digital-talent/i18n";
import { Dialog, Notice, Ol } from "@gc-digital-talent/ui";

import type { EquityDialogProps } from "../types";
import DialogFooter from "./DialogFooter";
import UnderReview from "./UnderReview";

interface FormValues {
  hasDisability: boolean;
}

const DisabilityDialog = ({
  isAdded,
  onSave,
  children,
  disabled,
}: EquityDialogProps) => {
  const intl = useIntl();
  const [isOpen, setOpen] = useState<boolean>(false);
  const methods = useForm<FormValues>({
    defaultValues: {
      hasDisability: isAdded,
    },
  });
  const { handleSubmit } = methods;

  const submitHandler: SubmitHandler<FormValues> = async (data: FormValues) => {
    await onSave(data.hasDisability).then(() => setOpen(false));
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
                defaultMessage: "Persons with disabilities",
                id: "hnu0R3",
                description: "Title of Person with a disability",
              }),
            },
          )}
        </Dialog.Header>
        <Dialog.Body>
          <UnderReview />
          <Notice.Root>
            <Notice.Content>
              {
                <>
                  {intl.formatMessage({
                    defaultMessage:
                      "A person with a disability has a long-term or recurring physical, mental, sensory, psychiatric or learning impairment, and:",
                    id: "GHQxHc",
                    description: "Definition of Person with a disability 1",
                  })}
                  <Ol>
                    <li>
                      {intl.formatMessage({
                        defaultMessage:
                          "considers himself or herself to be disadvantaged in employment by reason of that impairment; or",
                        id: "SlFceh",
                        description: "Definition of Person with a disability 2",
                      })}
                    </li>
                    <li>
                      {intl.formatMessage({
                        defaultMessage:
                          "believes that an employer or potential employer is likely to consider him or her to be disadvantaged in employment by reason of that impairment,",
                        id: "/QfyI9",
                        description: "Definition of Person with a disability 3",
                      })}
                    </li>
                  </Ol>
                  {intl.formatMessage({
                    defaultMessage:
                      "and includes persons whose functional limitations owing to their impairment have been accommodated in their current job or workplace.",
                    id: "mWijX9",
                    description: "Definition of Person with a disability 4",
                  })}
                </>
              }
            </Notice.Content>
          </Notice.Root>
          <FormProvider {...methods}>
            <form onSubmit={handleSubmit(submitHandler)}>
              <div className="mt-6">
                <Checklist
                  idPrefix="hasDisability"
                  id="hasDisability"
                  name="hasDisability"
                  legend={intl.formatMessage(formMessages.identifyAs)}
                  trackUnsaved={false}
                  items={[
                    {
                      value: "true",
                      label: intl.formatMessage({
                        defaultMessage: "a person with a disability.",
                        id: "X8e/zb",
                        description:
                          "Statement for when someone indicates they have a disability",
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

export default DisabilityDialog;
