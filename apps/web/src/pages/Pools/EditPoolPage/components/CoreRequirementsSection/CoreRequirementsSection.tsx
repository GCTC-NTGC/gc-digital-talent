import InboxStackIcon from "@heroicons/react/24/outline/InboxStackIcon";
import isEmpty from "lodash/isEmpty";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { useIntl } from "react-intl";
import { useMutation, useQuery } from "urql";

import { useFeatureFlags } from "@gc-digital-talent/env";
import { Input, RadioGroup, Select, Submit } from "@gc-digital-talent/forms";
import type { FragmentType } from "@gc-digital-talent/graphql";
import { PoolStatus, graphql, getFragment } from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import {
  commonMessages,
  formMessages,
  ENUM_SORT_ORDER,
  sortLocalizedEnumOptions,
  narrowEnumType,
  errorMessages,
} from "@gc-digital-talent/i18n";
import { toast } from "@gc-digital-talent/toast";
import { Button, ToggleSection } from "@gc-digital-talent/ui";

import ToggleForm from "~/components/ToggleForm/ToggleForm";
import useToggleSectionInfo from "~/hooks/useToggleSectionInfo";
import processMessages from "~/messages/processMessages";
import {
  hasAllEmptyFields,
  hasAllEmptyFieldsDeprecated,
  hasEmptyRequiredFields,
  hasEmptyRequiredFieldsDeprecated,
} from "~/validators/process/coreRequirements";

import type { SectionProps } from "../../types";
import ActionWrapper from "../ActionWrapper";
import { useEditPoolContext } from "../EditPoolContext";
import ConditionalCoreRequirements from "./ConditionalCoreRequirements";
import Display from "./Display";
import type { FormValues, CoreRequirementsSubmitData } from "./utils";
import {
  LocationOption,
  dataToFormValuesDeprecated,
  formValuesToProcessCoreRequirements,
  formValuesToSubmitData,
} from "./utils";

const EditPoolCoreRequirements_Fragment = graphql(/* GraphQL */ `
  fragment EditPoolCoreRequirements on Pool {
    id
    status {
      value
    }
    processIntent {
      value
      label {
        localized
      }
    }
    knownNumberOfPositions {
      value
      label {
        localized
      }
    }
    numberOfPositions
    exceedsLocationLimit
    mainOffice {
      id
      name {
        localized
      }
      provinceTerritory {
        value
        label {
          localized
        }
      }
    }
    locations {
      id
      isMainOffice
      name {
        localized
      }
      provinceTerritory {
        value
        label {
          localized
        }
      }
    }
    landClaimAgreements {
      value
      label {
        localized
      }
    }
    officePresence {
      value
      label {
        localized
      }
    }
    language {
      value
      label {
        localized
      }
    }
    securityClearance {
      value
      label {
        localized
      }
    }

    # Deprecated fields
    isRemote
    location {
      en
      fr
      localized
    }
  }
`);

const CoreRequirementOptions_Query = graphql(/* GraphQL */ `
  query CoreRequirementOptions {
    ...ConditionalCoreRequirementsOptions

    languages: localizedEnumOptions(enumName: "PoolLanguage") {
      ... on LocalizedPoolLanguage {
        value
        label {
          localized
        }
      }
    }
    processIntents: localizedEnumOptions(enumName: "ProcessIntent") {
      ... on LocalizedProcessIntent {
        value
        label {
          localized
        }
      }
    }
    securityStatuses: localizedEnumOptions(enumName: "SecurityStatus") {
      ... on LocalizedSecurityStatus {
        value
        label {
          localized
        }
      }
    }
  }
`);

const UpdateProcessCoreRequirements_Mutation = graphql(/* GraphQL */ `
  mutation UpdateProcessCoreRequirements(
    $id: UUID!
    $pool: UpdateProcessCoreRequirementsInput!
  ) {
    updateProcessCoreRequirements(id: $id, pool: $pool) {
      id
    }
  }
`);

type CoreRequirementsSectionProps = SectionProps<
  CoreRequirementsSubmitData,
  FragmentType<typeof EditPoolCoreRequirements_Fragment>
>;

const CoreRequirementsSection = ({
  poolQuery,
  sectionMetadata,
  onSave,
}: CoreRequirementsSectionProps) => {
  const intl = useIntl();
  const { jobPosterPolicyCompliance } = useFeatureFlags();
  const [{ data }] = useQuery({ query: CoreRequirementOptions_Query });
  const pool = getFragment(EditPoolCoreRequirements_Fragment, poolQuery);
  const isNull = jobPosterPolicyCompliance
    ? hasAllEmptyFields(pool)
    : hasAllEmptyFieldsDeprecated(pool);
  const emptyRequired = jobPosterPolicyCompliance
    ? hasEmptyRequiredFields(pool)
    : hasEmptyRequiredFieldsDeprecated(pool);
  const { isSubmitting } = useEditPoolContext();
  const [{ fetching: updating }, executeUpdateMutation] = useMutation(
    UpdateProcessCoreRequirements_Mutation,
  );
  const { isEditing, setIsEditing, icon } = useToggleSectionInfo({
    isNull,
    emptyRequired,
    fallbackIcon: InboxStackIcon,
  });

  const methods = useForm<FormValues>({
    resetOptions: { keepDirtyValues: true },
    values: jobPosterPolicyCompliance
      ? {
          processIntent: pool.processIntent?.value,
          knownNumberOfPositions: pool.knownNumberOfPositions?.value,
          numberOfPositions: pool.numberOfPositions ?? undefined,
          mainOffice: pool.mainOffice?.id,
          locations: unpackMaybes(pool.locations)
            .filter((location) => !location.isMainOffice)
            .flatMap((location) => location.id),
          exceedsLocationLimit: pool.exceedsLocationLimit ?? false,
          landClaimAgreements: unpackMaybes(pool.landClaimAgreements).flatMap(
            (agreement) => agreement.value,
          ),
          officePresence: unpackMaybes(pool.officePresence).flatMap(
            (presence) => presence.value,
          ),
          language: pool.language?.value,
          securityClearance: pool.securityClearance?.value,
        }
      : dataToFormValuesDeprecated(
          pool.language?.value,
          pool.securityClearance?.value,
          pool.isRemote,
          pool.location,
        ),
  });
  const { handleSubmit, control, watch } = methods;
  const locationOption = useWatch<FormValues>({
    control,
    name: "locationOption",
  });

  const watchSpecificLocationEn = watch("specificLocationEn");
  const watchSpecificLocationFr = watch("specificLocationFr");

  const updateCoreRequirements = async (formValues: FormValues) => {
    return executeUpdateMutation({
      id: pool.id,
      pool: formValuesToProcessCoreRequirements(formValues),
    }).then((result) => {
      if (result.data?.updateProcessCoreRequirements) {
        toast.success(
          intl.formatMessage({
            defaultMessage: "Process updated successfully!",
            id: "/ZlzNi",
            description: "Message displayed to user after pool is updated",
          }),
        );

        return;
      }

      toast.error(
        intl.formatMessage({
          defaultMessage: "Error: process update failed",
          id: "xnlBSd",
          description:
            "Message displayed to user after pool fails to get updated.",
        }),
      );

      throw new Error("Failed to update core requirements");
    });
  };

  const handleSave = async (formValues: FormValues) => {
    const save = jobPosterPolicyCompliance
      ? updateCoreRequirements(formValues)
      : onSave(formValuesToSubmitData(formValues));

    return save
      .then(() => {
        methods.reset(formValues, {
          keepDirty: false,
        });
        setIsEditing(false);
      })
      .catch(() => methods.reset(formValues));
  };

  // disabled unless status is draft
  const formDisabled = pool.status?.value !== PoolStatus.Draft;

  const notAvailable = intl.formatMessage(commonMessages.notAvailable);

  const subtitle = intl.formatMessage({
    defaultMessage:
      "This section covers requirements such as remote work, on-site locations, language, and security.",
    id: "+qkjh+",
    description: "Describes selecting additional requirements for a process.",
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
        rank="h2"
        size="h3"
        toggle={
          <ToggleForm.LabelledTrigger
            disabled={formDisabled}
            sectionTitle={sectionMetadata.title}
          />
        }
      >
        {sectionMetadata.title}
      </ToggleSection.Header>
      <p>{subtitle}</p>
      <ToggleSection.Content>
        <ToggleSection.InitialContent>
          {isNull ? <ToggleForm.NullDisplay /> : <Display pool={pool} />}
        </ToggleSection.InitialContent>
        <ToggleSection.OpenContent>
          <FormProvider {...methods}>
            <form onSubmit={handleSubmit(handleSave)}>
              <div className="mb-6 flex flex-col gap-y-6">
                {jobPosterPolicyCompliance ? (
                  <>
                    <RadioGroup
                      idPrefix="processIntent"
                      name="processIntent"
                      id="processIntent"
                      legend={intl.formatMessage(processMessages.processIntent)}
                      rules={{
                        required: intl.formatMessage(errorMessages.required),
                      }}
                      items={sortLocalizedEnumOptions(
                        ENUM_SORT_ORDER.PROCESS_INTENT,
                        narrowEnumType(
                          unpackMaybes(data?.processIntents),
                          "ProcessIntent",
                        ),
                      ).map((processIntent) => ({
                        value: processIntent.value,
                        label: processIntent.label?.localized ?? notAvailable,
                      }))}
                    />
                    <ConditionalCoreRequirements query={data} />
                  </>
                ) : (
                  <>
                    <RadioGroup
                      idPrefix="locationOption"
                      legend={intl.formatMessage(processMessages.location)}
                      name="locationOption"
                      id="locationOption"
                      items={[
                        {
                          value: LocationOption.RemoteOptional,
                          label: intl.formatMessage({
                            defaultMessage: "Remote optional (Recommended)",
                            id: "jphtnM",
                            description:
                              "Label displayed for 'remote optional' option",
                          }),
                        },
                        {
                          value: LocationOption.SpecificLocation,
                          label: intl.formatMessage({
                            defaultMessage: "Specific location (Specify below)",
                            id: "j3m2Ca",
                            description:
                              "Label displayed for 'specific location' option",
                          }),
                        },
                      ]}
                      disabled={formDisabled}
                    />
                    {locationOption === LocationOption.SpecificLocation ? (
                      <>
                        <Input
                          id="specificLocationEn"
                          name="specificLocationEn"
                          type="text"
                          label={intl.formatMessage({
                            defaultMessage: "Specific location",
                            id: "nCfeIa",
                            description:
                              "Label for a pool advertisement specific location",
                          })}
                          appendLanguageToLabel={"en"}
                          disabled={formDisabled}
                          maxLength={1023}
                          rules={{
                            validate: () => {
                              if (
                                watchSpecificLocationFr &&
                                isEmpty(watchSpecificLocationEn)
                              ) {
                                return false;
                              }

                              return true;
                            },
                          }}
                        />
                        <Input
                          id="specificLocationFr"
                          name="specificLocationFr"
                          type="text"
                          label={intl.formatMessage({
                            defaultMessage: "Specific location",
                            id: "nCfeIa",
                            description:
                              "Label for a pool advertisement specific location",
                          })}
                          appendLanguageToLabel={"fr"}
                          disabled={formDisabled}
                          maxLength={1023}
                          rules={{
                            validate: () => {
                              if (
                                watchSpecificLocationEn &&
                                isEmpty(watchSpecificLocationFr)
                              ) {
                                return false;
                              }

                              return true;
                            },
                          }}
                        />
                      </>
                    ) : undefined}
                  </>
                )}
                <div className="grid gap-6 sm:grid-cols-2">
                  <Select
                    id="languageRequirement"
                    label={intl.formatMessage(
                      processMessages.languageRequirement,
                    )}
                    name="language"
                    nullSelection={intl.formatMessage({
                      defaultMessage: "Select a language requirement",
                      id: "7pCluO",
                      description: "Placeholder for language requirement field",
                    })}
                    options={sortLocalizedEnumOptions(
                      ENUM_SORT_ORDER.POOL_LANGUAGE,
                      narrowEnumType(
                        unpackMaybes(data?.languages),
                        "PoolLanguage",
                      ),
                    ).map((language) => ({
                      value: language.value,
                      label: language.label?.localized ?? notAvailable,
                    }))}
                    rules={{
                      required: intl.formatMessage(errorMessages.required),
                    }}
                    disabled={formDisabled}
                    className="w-full"
                  />
                  <Select
                    id="securityRequirement"
                    label={intl.formatMessage(
                      processMessages.securityRequirement,
                    )}
                    name="securityClearance"
                    nullSelection={intl.formatMessage({
                      defaultMessage: "Select a security requirement",
                      id: "PVo1xK",
                      description: "Placeholder for security requirement field",
                    })}
                    options={sortLocalizedEnumOptions(
                      ENUM_SORT_ORDER.SECURITY_STATUS,
                      narrowEnumType(
                        unpackMaybes(data?.securityStatuses),
                        "SecurityStatus",
                      ),
                    ).map((securityStatus) => ({
                      value: securityStatus.value,
                      label: securityStatus.label?.localized ?? notAvailable,
                    }))}
                    rules={{
                      required: intl.formatMessage(errorMessages.required),
                    }}
                    disabled={formDisabled}
                    className="w-full"
                  />
                </div>
              </div>
              <ActionWrapper>
                {!formDisabled && (
                  <Submit
                    text={intl.formatMessage(formMessages.saveChanges)}
                    aria-label={intl.formatMessage({
                      defaultMessage: "Save core requirements",
                      id: "Iu55iw",
                      description: "Text on a button to save core requirements",
                    })}
                    color="secondary"
                    mode="solid"
                    isSubmitting={isSubmitting || updating}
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

export default CoreRequirementsSection;
export type { CoreRequirementsSubmitData };
