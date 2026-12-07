import NewspaperIcon from "@heroicons/react/24/outline/NewspaperIcon";
import type { JSX } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { useIntl } from "react-intl";

import { RichTextInput, Submit } from "@gc-digital-talent/forms";
import type {
  LocalizedString,
  FragmentType,
  UpdatePoolInput,
} from "@gc-digital-talent/graphql";
import { getFragment, graphql, PoolStatus } from "@gc-digital-talent/graphql";
import { commonMessages, formMessages } from "@gc-digital-talent/i18n";
import { Button, ToggleSection } from "@gc-digital-talent/ui";

import ToggleForm from "~/components/ToggleForm/ToggleForm";
import useCanUserEditPool from "~/hooks/useCanUserEditPool";
import useToggleSectionInfo from "~/hooks/useToggleSectionInfo";
import {
  hasAllEmptyFields,
  hasOneEmptyField,
} from "~/validators/process/additionalInformation";

import type { PublishedEditableSectionProps, SectionProps } from "../../types";
import ActionWrapper from "../ActionWrapper";
import { useEditPoolContext } from "../EditPoolContext";
import UpdatePublishedProcessDialog, {
  type FormValues as UpdateFormValues,
} from "../UpdatePublishedProcessDialog/UpdatePublishedProcessDialog";
import Display from "./Display";

const EditPoolAdditionalInformation_Fragment = graphql(/* GraphQL */ `
  fragment EditPoolAdditionalInformation on Pool {
    ...UpdatePublishedProcessDialog
    id
    status {
      value
      label {
        en
        fr
      }
    }
    additionalInformation {
      en
      fr
    }
  }
`);

interface FormValues {
  additionalInformationEn?: LocalizedString["en"];
  additionalInformationFr?: LocalizedString["fr"];
}

export type AdditionalInformationData = Pick<
  UpdatePoolInput,
  "additionalInformation"
>;

interface AdditionalInformationProps
  extends
    SectionProps<
      AdditionalInformationData,
      FragmentType<typeof EditPoolAdditionalInformation_Fragment>
    >,
    PublishedEditableSectionProps {}

const TEXT_AREA_MAX_WORDS_EN = 100;
const TEXT_AREA_MAX_WORDS_FR = TEXT_AREA_MAX_WORDS_EN + 30;

const AdditionalInformation = ({
  poolQuery,
  sectionMetadata,
  onSave,
  onUpdatePublished,
}: AdditionalInformationProps): JSX.Element => {
  const intl = useIntl();
  const pool = getFragment(EditPoolAdditionalInformation_Fragment, poolQuery);
  const isNull = hasAllEmptyFields(pool);
  const canEdit = useCanUserEditPool(pool.status?.value);
  const { isSubmitting } = useEditPoolContext();
  const { isEditing, setIsEditing, icon } = useToggleSectionInfo({
    isNull,
    emptyRequired: hasOneEmptyField(pool), // Not a required field
    fallbackIcon: NewspaperIcon,
    optional: true,
  });

  const dataToFormValues = (
    additionalInformation: LocalizedString | null | undefined,
  ): FormValues => ({
    additionalInformationEn: additionalInformation?.en ?? "",
    additionalInformationFr: additionalInformation?.fr ?? "",
  });

  const methods = useForm<FormValues>({
    defaultValues: dataToFormValues(pool.additionalInformation),
  });
  const { handleSubmit, watch } = methods;
  const values = watch();

  const onSuccess = (formValues: FormValues) => {
    methods.reset(formValues, { keepDirty: true });
    setIsEditing(false);
  };

  const handleSave = async (formValues: FormValues) => {
    return onSave({
      additionalInformation: {
        en: formValues.additionalInformationEn ?? "",
        fr: formValues.additionalInformationFr ?? "",
      },
    })
      .then(() => onSuccess(formValues))
      .catch(() => methods.reset(formValues));
  };

  const handleUpdatePublished = async (formValues: UpdateFormValues) => {
    await onUpdatePublished({
      ...formValues,
      additionalInformation: {
        en: values.additionalInformationEn,
        fr: values.additionalInformationFr,
      },
    }).then(() => onSuccess({ ...values }));
  };

  const subtitle = intl.formatMessage({
    defaultMessage:
      "Departments are encouraged not to use this section unless absolutely necessary. Information in this section is intended to be limited to important details about this specific process not captured elsewhere.",
    id: "aPBuwn",
    description:
      "Message explaining that the additional information section should only be used when necessary.",
  });

  return (
    <ToggleSection.Root
      id={`${sectionMetadata.id}-form`}
      open={isEditing}
      onOpenChange={setIsEditing}
    >
      <ToggleSection.Header
        icon={icon.icon}
        color={icon.color}
        rank="h3"
        size="h4"
        className="font-bold xs:whitespace-nowrap"
        toggle={
          <span className="whitespace-nowrap xs:-ml-2">
            <ToggleForm.LabelledTrigger
              disabled={!canEdit}
              sectionTitle={sectionMetadata.title}
            />
          </span>
        }
      >
        {sectionMetadata.title}
      </ToggleSection.Header>
      <p>{subtitle}</p>
      <ToggleSection.Content>
        <ToggleSection.InitialContent>
          {isNull ? (
            <ToggleForm.NullDisplay optional />
          ) : (
            <Display pool={pool} />
          )}
        </ToggleSection.InitialContent>
        <ToggleSection.OpenContent>
          <FormProvider {...methods}>
            <form onSubmit={handleSubmit(handleSave)}>
              <div className="my-6 grid gap-6 sm:grid-cols-2">
                <RichTextInput
                  id="additionalInformationEn"
                  label={intl.formatMessage({
                    defaultMessage: "Additional information",
                    id: "mNDsLc",
                    description: "Label for a process additional information",
                  })}
                  appendLanguageToLabel={"en"}
                  name="additionalInformationEn"
                  wordLimit={TEXT_AREA_MAX_WORDS_EN}
                  readOnly={!canEdit}
                />
                <RichTextInput
                  id="additionalInformationFr"
                  label={intl.formatMessage({
                    defaultMessage: "Additional information",
                    id: "mNDsLc",
                    description: "Label for a process additional information",
                  })}
                  appendLanguageToLabel={"fr"}
                  name="additionalInformationFr"
                  wordLimit={TEXT_AREA_MAX_WORDS_FR}
                  readOnly={!canEdit}
                />
              </div>

              <ActionWrapper>
                {canEdit && pool.status?.value === PoolStatus.Draft && (
                  <Submit
                    text={intl.formatMessage(formMessages.saveChanges)}
                    aria-label={intl.formatMessage({
                      defaultMessage: "Save additional information",
                      id: "S776oW",
                      description:
                        "Text on a button to save the pool additional information",
                    })}
                    color="secondary"
                    mode="solid"
                    isSubmitting={isSubmitting}
                  />
                )}
                {canEdit && pool.status?.value === PoolStatus.Published && (
                  <UpdatePublishedProcessDialog
                    poolQuery={pool}
                    onUpdatePublished={handleUpdatePublished}
                  />
                )}
                <ToggleSection.Close>
                  <Button mode="inline" type="button" color="warning">
                    {intl.formatMessage(commonMessages.cancel)}
                  </Button>
                </ToggleSection.Close>
              </ActionWrapper>
            </form>
          </FormProvider>
        </ToggleSection.OpenContent>
      </ToggleSection.Content>
    </ToggleSection.Root>
  );
};

export default AdditionalInformation;
