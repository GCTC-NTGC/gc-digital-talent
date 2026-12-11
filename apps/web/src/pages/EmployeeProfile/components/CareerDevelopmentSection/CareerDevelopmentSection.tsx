import LockClosedIcon from "@heroicons/react/24/outline/LockClosedIcon";
import QuestionMarkCircleIcon from "@heroicons/react/24/outline/QuestionMarkCircleIcon";
import { useEffect } from "react";
import type { SubmitHandler } from "react-hook-form";
import { FormProvider, useForm } from "react-hook-form";
import { useIntl } from "react-intl";
import { useMutation } from "urql";

import { useAuthorization } from "@gc-digital-talent/auth";
import { strToFormDate } from "@gc-digital-talent/date-helpers";
import {
  Checklist,
  DATE_SEGMENT,
  DateInput,
  localizedEnumToOptions,
  RadioGroup,
  Submit,
} from "@gc-digital-talent/forms";
import type {
  FragmentType,
  UpdateEmployeeProfileInput,
  TimeFrame,
  OrganizationTypeInterest,
  LearningOpportunitiesInterest,
} from "@gc-digital-talent/graphql";
import { graphql, getFragment } from "@gc-digital-talent/graphql";
import {
  boolToYesNo,
  UnauthorizedError,
  unpackMaybes,
} from "@gc-digital-talent/helpers";
import {
  commonMessages,
  errorMessages,
  ExecCoachingStatus,
  formMessages,
  getExecCoachingInterest,
  getExecCoachingStatus,
  getLearningOpportunitiesInterest,
  getMentorshipInterest,
  getMentorshipStatus,
  MentorshipStatus,
  narrowEnumType,
} from "@gc-digital-talent/i18n";
import { toast } from "@gc-digital-talent/toast";
import {
  Button,
  Notice,
  Separator,
  ToggleSection,
} from "@gc-digital-talent/ui";

import ToggleForm from "~/components/ToggleForm/ToggleForm";
import type { SectionIcon } from "~/hooks/useToggleSectionInfo";
import useToggleSectionInfo from "~/hooks/useToggleSectionInfo";
import messages from "~/messages/careerDevelopmentMessages";
import {
  hasAllEmptyFields,
  hasEmptyRequiredFields,
} from "~/validators/employeeProfile/careerDevelopment";

import Display from "./Display";
import {
  execCoachingStatusToData,
  execCoachingStatusToFormValues,
  mentorshipStatusToData,
  mentorshipStatusToFormValues,
  EmployeeProfileCareerDevelopment_Fragment,
  EmployeeProfileCareerDevelopmentOptions_Fragment,
} from "./utils";

const UpdateEmployeeProfileCareerDevelopment_Mutation = graphql(/* GraphQL */ `
  mutation UpdateEmployeeProfileCareerDevelopment(
    $id: UUID!
    $employeeProfile: UpdateEmployeeProfileInput!
  ) {
    updateEmployeeProfile(id: $id, employeeProfile: $employeeProfile) {
      userPublicProfile {
        id
      }
    }
  }
`);

export interface FormValues extends Pick<
  UpdateEmployeeProfileInput,
  "mentorshipInterest" | "execCoachingInterest"
> {
  lateralMoveInterest?: "yes" | "no";
  lateralMoveTimeFrame?: TimeFrame | null;
  lateralMoveOrganizationType?: OrganizationTypeInterest[] | null;
  promotionMoveInterest?: "yes" | "no";
  promotionMoveTimeFrame?: TimeFrame | null;
  promotionMoveOrganizationType?: OrganizationTypeInterest[] | null;
  learningOpportunitiesInterest?: LearningOpportunitiesInterest[] | null;
  eligibleRetirementYearKnown?: "yes" | "no";
  eligibleRetirementYear?: string | null;
  mentorshipStatus?: string | null;
  execInterest?: "yes" | "no";
  execCoachingStatus?: string | null;
}

interface CareerDevelopmentSectionProps {
  employeeProfileQuery: FragmentType<
    typeof EmployeeProfileCareerDevelopment_Fragment
  >;
  careerDevelopmentOptionsQuery: FragmentType<
    typeof EmployeeProfileCareerDevelopmentOptions_Fragment
  >;
  isVerifiedGovEmployee: boolean;
}

const CareerDevelopmentSection = ({
  employeeProfileQuery,
  careerDevelopmentOptionsQuery,
  isVerifiedGovEmployee,
}: CareerDevelopmentSectionProps) => {
  const intl = useIntl();
  const { userAuthInfo } = useAuthorization();
  const [{ fetching }, executeMutation] = useMutation(
    UpdateEmployeeProfileCareerDevelopment_Mutation,
  );

  const employeeProfile = getFragment(
    EmployeeProfileCareerDevelopment_Fragment,
    employeeProfileQuery,
  );

  const careerDevelopmentOptions = getFragment(
    EmployeeProfileCareerDevelopmentOptions_Fragment,
    careerDevelopmentOptionsQuery,
  );

  const careerDevelopmentMessages = messages(intl);
  const isNull = hasAllEmptyFields(employeeProfile);
  const {
    isEditing,
    setIsEditing,
    icon: verifiedIcon,
  } = useToggleSectionInfo({
    isNull,
    emptyRequired: hasEmptyRequiredFields(employeeProfile),
    fallbackIcon: QuestionMarkCircleIcon,
    optional: true,
  });

  const icon: SectionIcon = isVerifiedGovEmployee
    ? verifiedIcon
    : {
        icon: LockClosedIcon,
      };

  const handleError = () => {
    toast.error(
      intl.formatMessage({
        defaultMessage: "Failed updating career development preferences",
        id: "CKxLR/",
        description:
          "Message displayed when a user fails to update the employee profile information",
      }),
    );
  };

  const methods = useForm<FormValues>({
    defaultValues: {
      lateralMoveInterest: boolToYesNo(employeeProfile.lateralMoveInterest),
      lateralMoveTimeFrame: employeeProfile.lateralMoveTimeFrame?.value,
      lateralMoveOrganizationType: unpackMaybes(
        employeeProfile.lateralMoveOrganizationType,
      ).map((option) => option.value),
      promotionMoveInterest: boolToYesNo(employeeProfile.promotionMoveInterest),
      promotionMoveTimeFrame: employeeProfile.promotionMoveTimeFrame?.value,
      promotionMoveOrganizationType: unpackMaybes(
        employeeProfile.promotionMoveOrganizationType,
      ).map((option) => option.value),
      learningOpportunitiesInterest: unpackMaybes(
        employeeProfile.learningOpportunitiesInterest,
      ).map((option) => option.value),
      eligibleRetirementYearKnown: boolToYesNo(
        employeeProfile.eligibleRetirementYearKnown,
      ),
      eligibleRetirementYear: employeeProfile.eligibleRetirementYear ?? null,
      mentorshipStatus: mentorshipStatusToFormValues(
        employeeProfile.mentorshipStatus,
      ),
      mentorshipInterest: unpackMaybes(employeeProfile.mentorshipInterest).map(
        (option) => option.value,
      ),
      execInterest: boolToYesNo(employeeProfile.execInterest),
      execCoachingStatus: execCoachingStatusToFormValues(
        employeeProfile.execCoachingStatus,
      ),
      execCoachingInterest: unpackMaybes(
        employeeProfile.execCoachingInterest,
      ).map((option) => option.value),
    },
  });
  const { watch, resetField, handleSubmit } = methods;

  const watchLateralMoveInterest = watch("lateralMoveInterest");
  const watchPromotionMoveInterest = watch("promotionMoveInterest");
  const watchRetirementYearKnown = watch("eligibleRetirementYearKnown");

  useEffect(() => {
    const resetDirtyField = (name: keyof FormValues) => {
      resetField(name, {
        keepDirty: false,
        defaultValue: null,
      });
    };

    if (watchLateralMoveInterest === "no") {
      resetDirtyField("lateralMoveTimeFrame");
      resetDirtyField("lateralMoveOrganizationType");
    }

    if (watchPromotionMoveInterest === "no") {
      resetDirtyField("promotionMoveTimeFrame");
      resetDirtyField("promotionMoveOrganizationType");
    }

    if (watchRetirementYearKnown === "no") {
      resetDirtyField("eligibleRetirementYear");
    }
  }, [
    resetField,
    watchLateralMoveInterest,
    watchPromotionMoveInterest,
    watchRetirementYearKnown,
  ]);

  const handleSave: SubmitHandler<FormValues> = async ({
    lateralMoveInterest,
    lateralMoveTimeFrame,
    lateralMoveOrganizationType,
    promotionMoveInterest,
    promotionMoveTimeFrame,
    promotionMoveOrganizationType,
    learningOpportunitiesInterest,
    eligibleRetirementYearKnown,
    eligibleRetirementYear,
    mentorshipStatus,
    mentorshipInterest,
    execInterest,
    execCoachingStatus,
    execCoachingInterest,
  }: FormValues) => {
    if (!userAuthInfo?.id) {
      throw new UnauthorizedError();
    }

    return executeMutation({
      id: userAuthInfo.id,
      employeeProfile: {
        lateralMoveInterest: lateralMoveInterest === "yes",
        lateralMoveTimeFrame,
        lateralMoveOrganizationType: lateralMoveOrganizationType ?? null,
        promotionMoveInterest: promotionMoveInterest === "yes",
        promotionMoveTimeFrame,
        promotionMoveOrganizationType: promotionMoveOrganizationType ?? null,
        learningOpportunitiesInterest: learningOpportunitiesInterest ?? null,
        eligibleRetirementYearKnown: eligibleRetirementYearKnown === "yes",
        eligibleRetirementYear: eligibleRetirementYear ?? null,
        mentorshipStatus: mentorshipStatusToData(mentorshipStatus),
        mentorshipInterest: mentorshipInterest ?? [],
        execInterest: execInterest === "yes",
        execCoachingStatus: execCoachingStatusToData(execCoachingStatus),
        execCoachingInterest: execCoachingInterest ?? [],
      },
    })
      .then((result) => {
        if (result.data?.updateEmployeeProfile) {
          toast.success(
            intl.formatMessage({
              defaultMessage:
                "Career development preferences updated successfully!",
              id: "ECAM6A",
              description:
                "Message displayed when a user successfully updates employee profile information",
            }),
          );
          setIsEditing(false);
          methods.reset({
            lateralMoveInterest,
            lateralMoveTimeFrame,
            lateralMoveOrganizationType,
            promotionMoveInterest,
            promotionMoveTimeFrame,
            promotionMoveOrganizationType,
            learningOpportunitiesInterest,
            eligibleRetirementYearKnown,
            eligibleRetirementYear,
            mentorshipStatus,
            mentorshipInterest,
            execInterest,
            execCoachingStatus,
            execCoachingInterest,
          });
        } else {
          handleError();
        }
      })
      .catch(handleError);
  };

  const currentYear = new Date();
  const maxRetirementYear = new Date(currentYear.getFullYear() + 35, 0, 1);

  const subtitle = intl.formatMessage({
    defaultMessage:
      "This section of your profile allows you to express interest in a variety of specific options related to recruitment, mentorship, and promotional opportunities.",
    id: "Uj7TE2",
    description:
      "Describes the career development preferences of employee profile",
  });

  return (
    <ToggleSection.Root
      id="career-development-form"
      open={isEditing}
      onOpenChange={setIsEditing}
    >
      <ToggleSection.Header
        icon={icon.icon}
        color={icon.color}
        rank="h3"
        size="h4"
        toggle={
          isVerifiedGovEmployee ? (
            <ToggleForm.LabelledTrigger
              sectionTitle={intl.formatMessage({
                defaultMessage: "Career development preferences",
                id: "Ey8cB4",
                description: "Title for career development preferences section",
              })}
            />
          ) : undefined
        }
        className="font-bold"
      >
        {intl.formatMessage({
          defaultMessage: "Career development preferences",
          id: "Ey8cB4",
          description: "Title for career development preferences section",
        })}
      </ToggleSection.Header>
      <p>{subtitle}</p>
      <ToggleSection.Content>
        {isVerifiedGovEmployee ? (
          <>
            <ToggleSection.InitialContent>
              {isNull ? (
                <ToggleForm.NullDisplay />
              ) : (
                <Display
                  employeeProfileQuery={employeeProfileQuery}
                  careerDevelopmentOptionsQuery={careerDevelopmentOptionsQuery}
                />
              )}
            </ToggleSection.InitialContent>
            <ToggleSection.OpenContent>
              <FormProvider {...methods}>
                <form onSubmit={handleSubmit(handleSave)}>
                  <div className="flex flex-col gap-6">
                    <RadioGroup
                      idPrefix="lateralMoveInterest"
                      legend={careerDevelopmentMessages.lateralMoveInterest}
                      name="lateralMoveInterest"
                      id="lateralMoveInterest"
                      items={[
                        {
                          value: "no",
                          label: intl.formatMessage({
                            defaultMessage:
                              "I’m not looking for lateral movement right now.",
                            id: "55IkTu",
                            description:
                              "The lateral move interest described as not interested.",
                          }),
                        },
                        {
                          value: "yes",
                          label: intl.formatMessage({
                            defaultMessage:
                              "I’m interested in receiving opportunities for jobs at, or equivalent to, my current group and level.",
                            id: "1TFJ+r",
                            description:
                              "The lateral move interest described as interested.",
                          }),
                        },
                      ]}
                      rules={{
                        required: intl.formatMessage(errorMessages.required),
                      }}
                    />
                    {watchLateralMoveInterest === "yes" && (
                      <>
                        <RadioGroup
                          idPrefix="lateralMoveTimeFrame"
                          name="lateralMoveTimeFrame"
                          legend={
                            careerDevelopmentMessages.lateralMoveTimeFrame
                          }
                          items={localizedEnumToOptions(
                            narrowEnumType(
                              unpackMaybes(careerDevelopmentOptions?.timeFrame),
                              "TimeFrame",
                            ),
                            intl,
                          )}
                          rules={{
                            required: intl.formatMessage(
                              errorMessages.required,
                            ),
                          }}
                        />
                        <Checklist
                          idPrefix="lateralMoveOrganizationType"
                          name="lateralMoveOrganizationType"
                          legend={
                            careerDevelopmentMessages.lateralMoveOrganizationType
                          }
                          items={localizedEnumToOptions(
                            narrowEnumType(
                              unpackMaybes(
                                careerDevelopmentOptions?.organizationTypeInterest,
                              ),
                              "OrganizationTypeInterest",
                            ),
                            intl,
                          )}
                          rules={{
                            required: intl.formatMessage(
                              errorMessages.required,
                            ),
                          }}
                        />
                      </>
                    )}
                    <Separator space="none" decorative />
                    <RadioGroup
                      idPrefix="promotionMoveInterest"
                      legend={careerDevelopmentMessages.promotionMoveInterest}
                      name="promotionMoveInterest"
                      id="promotionMoveInterest"
                      items={[
                        {
                          value: "no",
                          label: intl.formatMessage({
                            defaultMessage:
                              "I’m not looking for a promotion or advancement right now.",
                            id: "tXLRmG",
                            description:
                              "The promotion move interest described as not interested.",
                          }),
                        },
                        {
                          value: "yes",
                          label: intl.formatMessage({
                            defaultMessage:
                              "I’m interested in receiving opportunities for promotion and advancement.",
                            id: "2tAqF/",
                            description:
                              "The promotion move interest described as interested.",
                          }),
                        },
                      ]}
                      rules={{
                        required: intl.formatMessage(errorMessages.required),
                      }}
                    />
                    {watchPromotionMoveInterest === "yes" && (
                      <>
                        <RadioGroup
                          idPrefix="promotionMoveTimeFrame"
                          name="promotionMoveTimeFrame"
                          legend={
                            careerDevelopmentMessages.promotionMoveTimeFrame
                          }
                          items={localizedEnumToOptions(
                            narrowEnumType(
                              unpackMaybes(careerDevelopmentOptions?.timeFrame),
                              "TimeFrame",
                            ),
                            intl,
                          )}
                          rules={{
                            required: intl.formatMessage(
                              errorMessages.required,
                            ),
                          }}
                        />
                        <Checklist
                          idPrefix="promotionMoveOrganizationType"
                          name="promotionMoveOrganizationType"
                          legend={
                            careerDevelopmentMessages.promotionMoveOrganizationType
                          }
                          items={localizedEnumToOptions(
                            narrowEnumType(
                              unpackMaybes(
                                careerDevelopmentOptions?.organizationTypeInterest,
                              ),
                              "OrganizationTypeInterest",
                            ),
                            intl,
                          )}
                          rules={{
                            required: intl.formatMessage(
                              errorMessages.required,
                            ),
                          }}
                        />
                      </>
                    )}
                    <Separator space="none" decorative />

                    <Checklist
                      idPrefix="learningOpportunitiesInterest"
                      name="learningOpportunitiesInterest"
                      legend={
                        careerDevelopmentMessages.learningOpportunitiesInterest
                      }
                      items={unpackMaybes(
                        narrowEnumType(
                          unpackMaybes(
                            careerDevelopmentOptions?.learningOpportunitiesInterest,
                          ),
                          "LearningOpportunitiesInterest",
                        ),
                      ).map(({ value }) => ({
                        value,
                        label: intl.formatMessage(
                          getLearningOpportunitiesInterest(value),
                        ),
                      }))}
                    />
                    <Separator space="none" decorative />
                    <RadioGroup
                      idPrefix="eligibleRetirementYearKnown"
                      legend={
                        careerDevelopmentMessages.eligibleRetirementYearKnown
                      }
                      name="eligibleRetirementYearKnown"
                      id="eligibleRetirementYearKnown"
                      items={[
                        {
                          value: "yes",
                          label: intl.formatMessage({
                            defaultMessage:
                              "I know the year in which I'm eligible to retire.",
                            id: "f0dhMc",
                            description:
                              "The eligible retirement year described as known.",
                          }),
                        },
                        {
                          value: "no",
                          label: intl.formatMessage({
                            defaultMessage:
                              "I'm not sure about the year I'm eligible to retire.",
                            id: "a5YBuH",
                            description:
                              "The eligible retirement year described as unknown.",
                          }),
                        },
                      ]}
                      rules={{
                        required: intl.formatMessage(errorMessages.required),
                      }}
                    />
                    {watchRetirementYearKnown === "yes" && (
                      <DateInput
                        id="eligibleRetirementYear"
                        name="eligibleRetirementYear"
                        legend={
                          careerDevelopmentMessages.eligibleRetirementYear
                        }
                        rules={{
                          required: intl.formatMessage(errorMessages.required),
                          min: {
                            value: strToFormDate(currentYear.toISOString()),
                            message: intl.formatMessage(
                              errorMessages.futureDate,
                            ),
                          },
                          max: {
                            value: strToFormDate(
                              maxRetirementYear.toISOString(),
                            ),
                            message: intl.formatMessage(errorMessages.maxDate, {
                              date: maxRetirementYear.getFullYear(),
                            }),
                          },
                        }}
                        show={[DATE_SEGMENT.Year]}
                      />
                    )}
                    <Separator space="none" decorative />
                    <RadioGroup
                      idPrefix="mentorshipStatus"
                      name="mentorshipStatus"
                      legend={careerDevelopmentMessages.mentorshipStatus}
                      items={[
                        { value: MentorshipStatus.NOT_PARTICIPATING },
                        ...narrowEnumType(
                          unpackMaybes(careerDevelopmentOptions?.mentorship),
                          "Mentorship",
                        ),
                        { value: MentorshipStatus.MENTEE_AND_MENTOR },
                      ].map(({ value }) => ({
                        value,
                        label: intl.formatMessage(getMentorshipStatus(value)),
                      }))}
                      rules={{
                        required: intl.formatMessage(errorMessages.required),
                      }}
                    />
                    <Checklist
                      idPrefix="mentorshipInterest"
                      name="mentorshipInterest"
                      legend={careerDevelopmentMessages.mentorshipInterest}
                      items={unpackMaybes(
                        narrowEnumType(
                          unpackMaybes(careerDevelopmentOptions?.mentorship),
                          "Mentorship",
                        ),
                      ).map(({ value }) => ({
                        value,
                        label: intl.formatMessage(getMentorshipInterest(value)),
                      }))}
                    />
                    <RadioGroup
                      idPrefix="execInterest"
                      name="execInterest"
                      legend={careerDevelopmentMessages.execInterest}
                      items={[
                        {
                          value: "no",
                          label: intl.formatMessage({
                            defaultMessage:
                              "I'm not interested in executive-level opportunities.",
                            id: "vFV5N8",
                            description:
                              "The executive interest described as not interested.",
                          }),
                        },
                        {
                          value: "yes",
                          label: intl.formatMessage({
                            defaultMessage:
                              "I'd like to be considered for executive-level opportunities.",
                            id: "WoZ3pB",
                            description:
                              "The executive interest described as interested.",
                          }),
                        },
                      ]}
                      rules={{
                        required: intl.formatMessage(errorMessages.required),
                      }}
                      context={careerDevelopmentMessages.execInterestContext}
                    />
                    <RadioGroup
                      idPrefix="execCoachingStatus"
                      name="execCoachingStatus"
                      legend={careerDevelopmentMessages.execCoachingStatus}
                      items={[
                        { value: ExecCoachingStatus.NOT_PARTICIPATING },
                        ...narrowEnumType(
                          unpackMaybes(careerDevelopmentOptions?.execCoaching),
                          "ExecCoaching",
                        ),
                        { value: ExecCoachingStatus.LEARNING_AND_COACHING },
                      ].map(({ value }) => ({
                        value,
                        label: intl.formatMessage(getExecCoachingStatus(value)),
                      }))}
                      rules={{
                        required: intl.formatMessage(errorMessages.required),
                      }}
                    />
                    <Checklist
                      idPrefix="execCoachingInterest"
                      name="execCoachingInterest"
                      legend={careerDevelopmentMessages.execCoachingInterest}
                      items={unpackMaybes(
                        narrowEnumType(
                          unpackMaybes(careerDevelopmentOptions?.execCoaching),
                          "ExecCoaching",
                        ),
                      ).map(({ value }) => ({
                        value,
                        label: intl.formatMessage(
                          getExecCoachingInterest(value),
                        ),
                      }))}
                      context={
                        careerDevelopmentMessages.execCoachingInterestContext
                      }
                    />
                    <div className="flex flex-wrap items-center gap-6">
                      <Submit
                        text={intl.formatMessage(formMessages.saveChanges)}
                        aria-label={intl.formatMessage({
                          defaultMessage: "Save career development preferences",
                          id: "rBtIUo",
                          description:
                            "Text on a button to save career development preferences form",
                        })}
                        color="secondary"
                        mode="solid"
                        isSubmitting={fetching}
                      />
                      <ToggleSection.Close>
                        <Button mode="inline" type="button" color="warning">
                          {intl.formatMessage(commonMessages.cancel)}
                        </Button>
                      </ToggleSection.Close>
                    </div>
                  </div>
                </form>
              </FormProvider>
            </ToggleSection.OpenContent>
          </>
        ) : (
          <Notice.Root>
            <Notice.Title>
              {intl.formatMessage({
                defaultMessage:
                  "This tool is available to Government of Canada employees",
                id: "xHQdue",
                description:
                  "Notice title on sections for employee profile page when not a verified employee.",
              })}
            </Notice.Title>
            <Notice.Content>
              <p>
                {intl.formatMessage({
                  defaultMessage:
                    "If you're a current Government of Canada employee, verify your work email and ensure your career experience is up to date to unlock employee tools.",
                  id: "TIuM+L",
                  description:
                    "Notice description on sections for employee profile page when not a verified employee.",
                })}
              </p>
            </Notice.Content>
          </Notice.Root>
        )}
      </ToggleSection.Content>
    </ToggleSection.Root>
  );
};

export default CareerDevelopmentSection;
