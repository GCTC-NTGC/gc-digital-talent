import { useState } from "react";
import { FormProvider, useForm, type SubmitHandler } from "react-hook-form";
import { useIntl } from "react-intl";

import { Input } from "@gc-digital-talent/forms";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import { errorMessages, formMessages } from "@gc-digital-talent/i18n";
import { Dialog, Notice } from "@gc-digital-talent/ui";

import { CommunityList } from "~/components/SelfDeclaration/CommunitySelection";
import { getSelfDeclarationLabels } from "~/components/SelfDeclaration/utils";
import type { FormValuesWithBoolean as FormValues } from "~/utils/indigenousDeclaration";
import {
  apiCommunitiesToFormValuesWithBoolean as apiCommunitiesToFormValues,
  formValuesToApiCommunities,
} from "~/utils/indigenousDeclaration";

import type { IndigenousDialogProps } from "../types";
import DialogFooter from "./DialogFooter";
import UnderReview from "./UnderReview";

interface FormValuesWithSignature extends FormValues {
  signature: string | undefined | null;
}

const IndigenousDialog = ({
  indigenousCommunities,
  signature,
  onSave,
  children,
  disabled,
}: IndigenousDialogProps) => {
  const intl = useIntl();
  const [isOpen, setOpen] = useState<boolean>(false);
  const methods = useForm<FormValuesWithSignature>({
    defaultValues: {
      ...apiCommunitiesToFormValues(
        unpackMaybes(
          indigenousCommunities.flatMap((community) => community.value),
        ),
      ),
      signature,
    },
  });
  const { handleSubmit, watch } = methods;
  const communities = watch("communities");
  const hasCommunitiesSelected = communities && communities.length > 0;

  const submitHandler: SubmitHandler<FormValuesWithSignature> = async (
    data: FormValuesWithSignature,
  ) => {
    const newCommunities = formValuesToApiCommunities(data);
    await onSave({
      indigenousCommunities: newCommunities,
      indigenousDeclarationSignature:
        newCommunities.length > 0 ? data.signature : null,
    }).then(() => setOpen(false));
  };

  const labels = getSelfDeclarationLabels(intl);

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
                defaultMessage: "Indigenous Peoples",
                id: "HB7Pty",
                description: "Title of Indigenous identity",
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
                  "An Indigenous person is a North American Indian or a member of a First Nation, Métis or Inuit. North American Indians or members of a First Nation include status, treaty or registered Indians, as well as non-status and non-registered Indians.",
                id: "eMijB0",
                description: "Definition of Indigenous identity",
              })}
            </Notice.Content>
          </Notice.Root>
          <FormProvider {...methods}>
            <form onSubmit={handleSubmit(submitHandler)}>
              <p className="mt-6 mb-3">
                {intl.formatMessage({
                  defaultMessage:
                    "You can self-declare with one or more of the communities listed alphabetically below.",
                  id: "CWy2xr",
                  description:
                    "Text that appears before employment equity form options.",
                })}
              </p>
              <div className="mt-6 mb-9">
                <CommunityList labels={labels} />
              </div>

              {hasCommunitiesSelected && (
                <>
                  <p className="mb-6">
                    {intl.formatMessage({
                      defaultMessage:
                        "By submitting your signature (typing your full name), you are contributing to an honest and safe space for Indigenous Peoples to access these job opportunities.",
                      id: "9LR5wC",
                      description:
                        "Disclaimer before signing Indigenous self-declaration form",
                    })}
                  </p>
                  <Input
                    id="signature"
                    name="signature"
                    type="text"
                    label={labels.signature}
                    rules={{
                      required: intl.formatMessage(errorMessages.required),
                    }}
                  />
                </>
              )}
              <Dialog.Footer>
                <DialogFooter
                  disabled={disabled}
                  saveText={
                    hasCommunitiesSelected
                      ? intl.formatMessage({
                          defaultMessage: "Sign and save changes",
                          id: "fgVziE",
                          description:
                            "Button text to submit indigenous identity form.",
                        })
                      : intl.formatMessage(formMessages.saveChanges)
                  }
                />
              </Dialog.Footer>
            </form>
          </FormProvider>
        </Dialog.Body>
      </Dialog.Content>
    </Dialog.Root>
  );
};

export default IndigenousDialog;
