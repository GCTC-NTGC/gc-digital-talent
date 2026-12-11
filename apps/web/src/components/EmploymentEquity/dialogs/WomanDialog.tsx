import { useState, type ReactNode } from "react";
import { FormProvider, useForm, type SubmitHandler } from "react-hook-form";
import { useIntl } from "react-intl";

import { Checklist } from "@gc-digital-talent/forms";
import { formMessages, getLocale, type Locales } from "@gc-digital-talent/i18n";
import { Dialog, Link, Notice } from "@gc-digital-talent/ui";

import type { EquityDialogProps } from "../types";
import DialogFooter from "./DialogFooter";
import UnderReview from "./UnderReview";

interface FormValues {
  isWoman: boolean;
}

const employmentEquityActLink = (locale: Locales, chunks: ReactNode) => (
  <Link
    external
    newTab
    href={
      locale === "en"
        ? "https://laws-lois.justice.gc.ca/eng/acts/e-5.401/page-1.html"
        : "https://laws-lois.justice.gc.ca/fra/lois/e-5.401/page-1.html"
    }
  >
    {chunks}
  </Link>
);

const WomanDialog = ({
  isAdded,
  onSave,
  children,
  disabled,
}: EquityDialogProps) => {
  const intl = useIntl();
  const locale = getLocale(intl);
  const [isOpen, setOpen] = useState<boolean>(false);
  const methods = useForm<FormValues>({
    defaultValues: {
      isWoman: isAdded,
    },
  });
  const { handleSubmit } = methods;

  const submitHandler: SubmitHandler<FormValues> = async (data: FormValues) => {
    await onSave(data.isWoman).then(() => setOpen(false));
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
                defaultMessage: "Women",
                id: "QDlA9t",
                description: "Title of the Woman category",
              }),
            },
          )}
        </Dialog.Header>
        <Dialog.Body>
          <UnderReview />
          <Notice.Root>
            <Notice.Content>
              {intl.formatMessage(
                {
                  defaultMessage:
                    "Women are members of a designated group under the <link>Employment Equity Act</link>.",
                  id: "T2HUOB",
                  description: "Definition of the Woman category",
                },
                {
                  link: (chunks: ReactNode) =>
                    employmentEquityActLink(locale, chunks),
                },
              )}
            </Notice.Content>
          </Notice.Root>
          <FormProvider {...methods}>
            <form onSubmit={handleSubmit(submitHandler)}>
              <div className="mt-6">
                <Checklist
                  idPrefix="isWoman"
                  id="isWoman"
                  name="isWoman"
                  legend={intl.formatMessage(formMessages.identifyAs)}
                  trackUnsaved={false}
                  items={[
                    {
                      value: "true",
                      label: intl.formatMessage({
                        defaultMessage: "a woman.",
                        id: "SK20us",
                        description:
                          "Statement for when someone indicates they are a woman",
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

export default WomanDialog;
