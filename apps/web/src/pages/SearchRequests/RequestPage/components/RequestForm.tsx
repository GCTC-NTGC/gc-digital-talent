import type { ReactNode } from "react";
import { useEffect } from "react";
import type { SubmitHandler } from "react-hook-form";
import { FormProvider, useForm } from "react-hook-form";
import { useIntl } from "react-intl";
import { useBlocker, useNavigate } from "react-router";
import { useMutation, useQuery } from "urql";

import {
  Checkbox,
  Combobox,
  Input,
  RadioGroup,
  Submit,
  TextArea,
  localizedEnumToOptions,
  objectsToSortedOptions,
} from "@gc-digital-talent/forms";
import {
  graphql,
  getFragment,
  FlexibleWorkLocation,
  TalentRequestPositionType,
} from "@gc-digital-talent/graphql";
import type {
  TalentRequestReason,
  FragmentType,
  CreateTalentRequestMutation,
  CreateTalentRequestInput,
} from "@gc-digital-talent/graphql";
import { notEmpty, unpackMaybes } from "@gc-digital-talent/helpers";
import {
  errorMessages,
  narrowEnumType,
  ENUM_SORT_ORDER,
  sortLocalizedEnumOptions,
  getLocale,
} from "@gc-digital-talent/i18n";
import { removeFromSessionStorage } from "@gc-digital-talent/storage";
import { toast } from "@gc-digital-talent/toast";
import { Heading, Link, Pending, Separator } from "@gc-digital-talent/ui";

import SearchRequestFilters from "~/components/SearchRequestFilters/SearchRequestFilters";
import SEO from "~/components/SEO/SEO";
import { TALENT_REQUEST_STATE_KEY } from "~/constants/storageKeys";
import useRoutes from "~/hooks/useRoutes";
import talentRequestMessages from "~/messages/talentRequestMessages";
import type {
  PartialApplicantFilter,
  FormValues as SearchFormValues,
} from "~/types/talentRequestForm";
import { getBasicFullNameLabel } from "~/utils/nameUtils";

import { useTalentRequestState } from "../../SearchPage/hooks";

const directiveLink = (chunks: ReactNode, href: string) => (
  <Link href={href} newTab external>
    {chunks}
  </Link>
);
// Have to explicitly define this type since the backing object of the form has to be fully nullable.
interface FormValues {
  fullName?: string;
  email?: string;
  jobTitle?: string;
  managerJobTitle?: string;
  positionType?: boolean;
  reason: TalentRequestReason;
  additionalComments?: string;
  hrAdvisorEmail?: string;
  department?: string;
}

export const RequestFormClassification_Fragment = graphql(/* GraphQL */ `
  fragment RequestFormClassification on Classification {
    id
    group
    level
    groupAndLevel
    displayName
  }
`);

export const RequestFormSkill_Fragment = graphql(/* GraphQL */ `
  fragment RequestFormSkill on Skill {
    id
    name {
      localized
    }
  }
`);

export const RequestFormDepartment_Fragment = graphql(/* GraphQL */ `
  fragment RequestFormDepartment on Department {
    id
    departmentNumber
    name {
      en
      fr
    }
  }
`);

const RequestFormCommunity_Fragment = graphql(/* GraphQL */ `
  fragment RequestFormCommunity on Community {
    id
    key
    name {
      en
      fr
    }
  }
`);

const RequestFormDefaultUser_Fragment = graphql(/** GraphQL */ `
  fragment RequestFormDefaultUser on User {
    govEmployeeProfile {
      firstName
      lastName
      role
      workEmail
      department {
        id
      }
    }
  }
`);

const PoolsInFilter_Query = graphql(/* GraphQL */ `
  query PoolsInFilter($includeIds: [UUID!]) {
    poolsPaginated(includeIds: $includeIds, first: 1000) {
      data {
        id
        name {
          en
          fr
        }
        classification {
          id
          group
          level
          groupAndLevel
          displayName
        }
        workStream {
          id
          name {
            en
            fr
          }
        }
      }
    }
  }
`);

const RequestOptions_Query = graphql(/* GraphQL */ `
  query RequestOptions {
    requestReasons: localizedEnumOptions(enumName: "TalentRequestReason") {
      ... on LocalizedTalentRequestReason {
        value
        label {
          localized
        }
      }
    }
    languageAbilities: localizedEnumOptions(enumName: "LanguageAbility") {
      ... on LocalizedLanguageAbility {
        value
        label {
          localized
        }
      }
    }
    workRegions: localizedEnumOptions(enumName: "WorkRegion") {
      ... on LocalizedWorkRegion {
        value
        label {
          localized
        }
      }
    }
    flexibleWorkLocations: localizedEnumOptions(
      enumName: "FlexibleWorkLocation"
    ) {
      ... on LocalizedFlexibleWorkLocation {
        value
        label {
          localized
        }
      }
    }
    operationalRequirements: localizedEnumOptions(
      enumName: "OperationalRequirement"
    ) {
      ... on LocalizedOperationalRequirement {
        value
        label {
          localized
        }
      }
    }
    talentSources: localizedEnumOptions(enumName: "TalentRequestSource") {
      ... on LocalizedTalentRequestSource {
        value
        label {
          localized
        }
      }
    }
    workStreams {
      id
      key
      name {
        en
        fr
      }
      community {
        id
        key
      }
    }
  }
`);

export interface RequestFormProps {
  departmentsQuery: FragmentType<typeof RequestFormDepartment_Fragment>[];
  skills: FragmentType<typeof RequestFormSkill_Fragment>[];
  classificationsQuery: FragmentType<
    typeof RequestFormClassification_Fragment
  >[];
  communitiesQuery: FragmentType<typeof RequestFormCommunity_Fragment>[];
  defaultUserQuery?: FragmentType<typeof RequestFormDefaultUser_Fragment>;
  searchFormInitialValues?: SearchFormValues;
  handleCreateTalentRequest: (
    data: CreateTalentRequestInput,
  ) => Promise<CreateTalentRequestMutation["createTalentRequest"]>;
}

export const RequestForm = ({
  departmentsQuery,
  skills: skillsQuery,
  classificationsQuery,
  communitiesQuery,
  defaultUserQuery,
  handleCreateTalentRequest,
}: RequestFormProps) => {
  const intl = useIntl();
  const locale = getLocale(intl);
  const paths = useRoutes();
  const navigate = useNavigate();
  const [{ applicantFilter, candidateCount }] = useTalentRequestState();
  const [{ data: optionsData }] = useQuery({
    query: RequestOptions_Query,
  });
  const [{ data: poolsData }] = useQuery({
    query: PoolsInFilter_Query,
    variables: {
      includeIds: unpackMaybes(applicantFilter?.pools).map(({ id }) => id),
    },
  });
  const skills = getFragment(RequestFormSkill_Fragment, skillsQuery);
  const classifications = getFragment(
    RequestFormClassification_Fragment,
    classificationsQuery,
  );
  const departments = getFragment(
    RequestFormDepartment_Fragment,
    departmentsQuery,
  );
  const communities = getFragment(
    RequestFormCommunity_Fragment,
    communitiesQuery,
  );
  const defaultUser = getFragment(
    RequestFormDefaultUser_Fragment,
    defaultUserQuery,
  );
  const user = defaultUser?.govEmployeeProfile;

  // We should always receive exactly one stream and only its ID
  const selectedStreamId = applicantFilter?.qualifiedInWorkStreams?.[0]?.id;
  const selectedStream = optionsData?.workStreams?.find(
    (s) => s?.id === selectedStreamId,
  );
  // The search page sets `community` explicitly from the card/pool the request
  // was submitted from (a pool's community can legitimately differ from its
  // work stream's community). Fall back to the stream-derived community when
  // absent (e.g. the pool itself has no community set) — used for both the
  // actual submission and the "Summary of filters" display, so they agree.
  const effectiveCommunityId =
    applicantFilter?.community?.id ?? selectedStream?.community?.id;

  const talentSourceOptionsData = narrowEnumType(
    narrowEnumType(
      unpackMaybes(optionsData?.talentSources),
      "TalentRequestSource",
    ),
    "TalentRequestSource",
  );

  // The search form repopulates from the stored request state, so only clear
  // that state when leaving for anywhere else.
  const blocker = useBlocker(
    ({ nextLocation }) => nextLocation.pathname !== paths.search(),
  );

  useEffect(() => {
    if (blocker.state === "blocked") {
      removeFromSessionStorage(TALENT_REQUEST_STATE_KEY);
      blocker.proceed();
    }
  }, [blocker]);

  const formMethods = useForm<FormValues>({
    defaultValues: {
      fullName: getBasicFullNameLabel(user?.firstName, user?.lastName),
      email: user?.workEmail ?? "",
      managerJobTitle: user?.role ?? "",
      department: user?.department?.id,
    },
  });
  const { handleSubmit } = formMethods;

  const formValuesToSubmitData = (
    values: FormValues,
  ): CreateTalentRequestInput => {
    // checkbox checked/true means position has supervising duties
    const positionTypeMassaged = values?.positionType
      ? TalentRequestPositionType.TeamLead
      : TalentRequestPositionType.IndividualContributor;

    // always append ONSITE to the flexible locations region
    const adjustedFlexibleWorkLocations = [
      ...(applicantFilter?.flexibleWorkLocations ?? []),
      FlexibleWorkLocation.Onsite,
    ];

    return {
      fullName: values.fullName ?? "",
      email: values.email ?? "",
      jobTitle: values.jobTitle ?? "",
      managerJobTitle: values.managerJobTitle ?? "",
      positionType: positionTypeMassaged,
      reason: values.reason,
      additionalComments: values.additionalComments,
      hrAdvisorEmail: values.hrAdvisorEmail ?? "",
      wasEmpty: candidateCount === 0,
      community: {
        connect: effectiveCommunityId,
      },
      applicantFilter: {
        create: {
          positionDuration: applicantFilter?.positionDuration ?? null,
          hasDiploma: applicantFilter?.hasDiploma
            ? applicantFilter?.hasDiploma
            : false,
          equity: applicantFilter?.equity,
          languageAbility: applicantFilter?.languageAbility,
          operationalRequirements: applicantFilter?.operationalRequirements,
          talentSources: applicantFilter?.talentSources,
          qualifiedInWorkStreams: {
            sync: applicantFilter?.qualifiedInWorkStreams
              ? applicantFilter?.qualifiedInWorkStreams
                  ?.filter(notEmpty)
                  .map(({ id }) => id)
              : [],
          },
          community: {
            connect: effectiveCommunityId,
          },
          pools: {
            sync: applicantFilter?.pools
              ? applicantFilter?.pools?.filter(notEmpty).map(({ id }) => id)
              : [],
          },
          locationPreferences: applicantFilter?.locationPreferences ?? [],
          flexibleWorkLocations: unpackMaybes(adjustedFlexibleWorkLocations),
          skills: {
            sync: applicantFilter?.skills
              ? applicantFilter?.skills?.filter(notEmpty).map(({ id }) => id)
              : [],
          },
          qualifiedInClassifications: {
            sync: applicantFilter?.qualifiedInClassifications
              ? applicantFilter.qualifiedInClassifications
                  .filter(notEmpty)
                  .map((qualifiedClassification) => {
                    const cl = classifications.find((classification) => {
                      return (
                        classification.group ===
                          qualifiedClassification?.group &&
                        classification.level === qualifiedClassification.level
                      );
                    });
                    return cl?.id;
                  })
                  .filter(notEmpty)
              : [],
          },
        },
      },
      department: { connect: values.department ?? "" },
    };
  };

  const handleSubmitError = () => {
    toast.error(
      intl.formatMessage({
        defaultMessage: "Error: creating request failed",
        id: "9nIALc",
        description:
          "Message displayed to user after a pool candidate request fails to get created.",
      }),
    );
  };

  const onSubmit: SubmitHandler<FormValues> = async (data) => {
    try {
      const res = await handleCreateTalentRequest({
        ...formValuesToSubmitData(data),
        initialResultCount: candidateCount,
      });

      if (res) {
        removeFromSessionStorage(TALENT_REQUEST_STATE_KEY);
        await navigate(paths.requestConfirmation(res.id));
        toast.success(
          intl.formatMessage({
            defaultMessage: "Request created successfully!",
            id: "gUb3PY",
            description:
              "Message displayed to user after a pool candidate request is created successfully.",
          }),
        );
      } else {
        handleSubmitError();
      }
    } catch {
      handleSubmitError();
    }
  };

  // The applicantFilter from the location state needs to be changed from ApplicantFilterInput to the type ApplicantFilter for the SearchRequestFilters visual component.
  const applicantFilterInputToType: PartialApplicantFilter = {
    __typename: "ApplicantFilter",
    id: "", // Set Id to empty string since the TalentRequest doesn't exist yet.
    ...applicantFilter,
    positionDuration: unpackMaybes(applicantFilter?.positionDuration),
    languageAbility: narrowEnumType(
      unpackMaybes(optionsData?.languageAbilities),
      "LanguageAbility",
    ).find((option) => option.value === applicantFilter?.languageAbility),
    locationPreferences: unpackMaybes(
      applicantFilter?.locationPreferences?.map((workRegion) =>
        narrowEnumType(
          unpackMaybes(optionsData?.workRegions),
          "WorkRegion",
        ).find((option) => option.value === workRegion),
      ),
    ),
    flexibleWorkLocations: unpackMaybes(
      applicantFilter?.flexibleWorkLocations?.map((loc) =>
        narrowEnumType(
          unpackMaybes(optionsData?.flexibleWorkLocations),
          "FlexibleWorkLocation",
        ).find((option) => option.value === loc),
      ),
    ),
    operationalRequirements: unpackMaybes(
      applicantFilter?.operationalRequirements?.map((requirement) =>
        narrowEnumType(
          unpackMaybes(optionsData?.operationalRequirements),
          "OperationalRequirement",
        ).find((option) => option.value === requirement),
      ),
    ),
    talentSources: unpackMaybes(
      applicantFilter?.talentSources?.map((source) =>
        talentSourceOptionsData.find((option) => option.value === source),
      ),
    ),
    qualifiedInWorkStreams: unpackMaybes(optionsData?.workStreams).filter(
      (workStream) =>
        applicantFilter?.qualifiedInWorkStreams?.some(
          (filterStream) => filterStream?.id === workStream?.id,
        ),
    ),
    qualifiedInClassifications:
      applicantFilter?.qualifiedInClassifications
        ?.map((qualifiedClassification) => {
          return classifications.find((classification) => {
            return (
              classification.group === qualifiedClassification?.group &&
              classification.level === qualifiedClassification.level
            );
          });
        })
        .filter(notEmpty) ?? [],
    skills:
      applicantFilter?.skills
        ?.map((skillId) => {
          return skills.find((skill) => {
            return skill && skill.id === skillId?.id;
          });
        })
        .filter(notEmpty) ?? [],
    pools: unpackMaybes(poolsData?.poolsPaginated.data),
    community: communities?.find((c) => c.id === effectiveCommunityId),
  };

  return (
    <section>
      <Heading rank="h2" size="h6" className="mt-0 mb-3 font-bold">
        {intl.formatMessage({
          defaultMessage: "Your contact information",
          id: "T8J2Lp",
          description:
            "Form header for filling in contact information section.",
        })}
      </Heading>
      <p className="mb-6">
        {intl.formatMessage({
          defaultMessage:
            "To submit a request, please provide the following information so we can contact you.",
          id: "GHvRHc",
          description: "Explanation message for request form.",
        })}
      </p>
      <FormProvider {...formMethods}>
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="grid gap-6 xs:grid-cols-2">
            <Input
              id="fullName"
              type="text"
              name="fullName"
              label={intl.formatMessage({
                defaultMessage: "Full name",
                id: "IBc2sp",
                description: "Label for full name",
              })}
              rules={{
                required: intl.formatMessage(errorMessages.required),
              }}
            />
            <Combobox
              id="department"
              name="department"
              label={intl.formatMessage({
                defaultMessage: "Department or hiring organization",
                id: "OgbLp1",
                description:
                  "Label for department select input in the request form",
              })}
              options={objectsToSortedOptions([...departments], intl)}
              rules={{
                required: intl.formatMessage(errorMessages.required),
              }}
            />
            <Input
              id="email"
              type="email"
              name="email"
              label={intl.formatMessage({
                defaultMessage: "Government of Canada email",
                id: "CxZGd2",
                description:
                  "Label for government of canada email input in the request form",
              })}
              rules={{
                required: intl.formatMessage(errorMessages.required),
              }}
            />
            <Input
              id="managerJobTitle"
              type="text"
              name="managerJobTitle"
              label={intl.formatMessage({
                defaultMessage: "What is your job title?",
                id: "AgUBsQ",
                description: "Input label asking for the user's job title.",
              })}
              rules={{
                required: intl.formatMessage(errorMessages.required),
              }}
            />
            <Input
              id="hrAdvisorEmail"
              type="email"
              name="hrAdvisorEmail"
              label={intl.formatMessage(talentRequestMessages.hrAdvisorEmail)}
            />
          </div>
          <Heading rank="h2" size="h6" className="mt-12 mb-6 font-bold">
            {intl.formatMessage({
              defaultMessage: "Reason for the talent request",
              id: "8EbhWx",
              description:
                "Form header for filling in the reason why the user is submitting the request.",
            })}
          </Heading>
          <RadioGroup
            id="reason"
            name="reason"
            idPrefix="reason"
            legend={intl.formatMessage({
              defaultMessage:
                "Select the option that best represents your reason for submitting this talent request",
              id: "cXszfI",
              description:
                "Legend for the options related to the reason for submitting a request.",
            })}
            rules={{ required: intl.formatMessage(errorMessages.required) }}
            items={localizedEnumToOptions(
              sortLocalizedEnumOptions(
                ENUM_SORT_ORDER.TALENT_REQUEST_REASON,
                narrowEnumType(
                  unpackMaybes(optionsData?.requestReasons),
                  "TalentRequestReason",
                ),
              ),
              intl,
            )}
          />
          <p className="my-6">
            {intl.formatMessage(
              {
                defaultMessage:
                  "Learn more about the <directiveLink>Directive on Digital Talent</directiveLink>.",
                id: "gZaILA",
                description: "Link to more information on the directive.",
              },
              {
                directiveLink: (chunks: ReactNode) =>
                  directiveLink(
                    chunks,
                    locale === "en"
                      ? "https://www.tbs-sct.canada.ca/pol/doc-eng.aspx?id=32749"
                      : "https://www.tbs-sct.canada.ca/pol/doc-fra.aspx?id=32749",
                  ),
              },
            )}
          </p>
          <Heading rank="h2" size="h6" className="mt-12 mb-6 font-bold">
            {intl.formatMessage({
              defaultMessage: "Details about the job opportunity",
              id: "FNgThS",
              description:
                "Form header for filling in job opportunity information section.",
            })}
          </Heading>
          <div className="grid gap-6 xs:grid-cols-2">
            <Checkbox
              id="positionType"
              name="positionType"
              boundingBox
              boundingBoxLabel={intl.formatMessage({
                defaultMessage: "Will this position be supervising others?",
                id: "tKyj1t",
                description:
                  "Label for input asking whether a job opportunity will have supervising duties.",
              })}
              label={intl.formatMessage(
                talentRequestMessages.supervisoryPositionYes,
              )}
            />
            <Input
              id="jobTitle"
              type="text"
              name="jobTitle"
              label={intl.formatMessage({
                defaultMessage: "What is the job title for this position?",
                id: "7lCUIL",
                description: "Label for job title input in the request form",
              })}
              rules={{
                required: intl.formatMessage(errorMessages.required),
              }}
            />
          </div>
          <p className="my-6">
            {intl.formatMessage({
              defaultMessage:
                "In this field please include any additional details and qualifications you are seeking from the candidates such as: programming languages, certifications, knowledge, or a specific work location.",
              id: "Zzd/sJ",
              description:
                "Blurb before additional comments textarea in the request form.",
            })}
          </p>
          {candidateCount === 0 ? (
            <p className="my-6">
              {intl.formatMessage({
                defaultMessage:
                  "If you are submitting a form that had zero estimated candidates, let us know more about this request in the comments.",
                id: "adM1fA",
                description:
                  "Instructions to provide additional details when submitting a request with no candidates",
              })}
            </p>
          ) : null}

          <TextArea
            id="additionalComments"
            name="additionalComments"
            label={intl.formatMessage(talentRequestMessages.additionalComments)}
            rows={8}
          />
          <Heading rank="h2" size="h6" className="mt-12 mb-6 font-bold">
            {intl.formatMessage({
              defaultMessage: "Summary of filters",
              id: "emx1cK",
              description: "Title of Summary of filters section",
            })}
          </Heading>

          <SearchRequestFilters
            filters={applicantFilterInputToType}
            flexibleWorkLocationOptions={narrowEnumType(
              unpackMaybes(optionsData?.flexibleWorkLocations),
              "FlexibleWorkLocation",
            )}
            talentSourceOptions={talentSourceOptionsData}
          />
          <Separator />
          <p className="mb-6 font-bold">
            {intl.formatMessage(
              {
                defaultMessage:
                  "Request for pool candidates: <secondary>{candidateCountNumber, plural, =0 {no candidates} one {# estimated candidate} other {# estimated candidates}}</secondary>",
                id: "kexYOS",
                description:
                  "Total estimated candidates message in summary of filters",
              },
              {
                candidateCountNumber: candidateCount ?? 0,
              },
            )}
          </p>
          <div className="flex flex-wrap items-center gap-6">
            <Submit
              text={intl.formatMessage({
                defaultMessage: "Submit request",
                id: "4CLNTw",
                description: "Submit button text on request form.",
              })}
            />
            <Link mode="inline" color="warning" href={paths.search()}>
              {intl.formatMessage({
                defaultMessage: "Back",
                id: "L8k+lC",
                description:
                  "Back button located next to the submit button on the request form.",
              })}
            </Link>
          </div>
        </form>
      </FormProvider>
    </section>
  );
};

const CreateTalentRequest_Mutation = graphql(/* GraphQL */ `
  mutation CreateTalentRequest($talentRequest: CreateTalentRequestInput!) {
    createTalentRequest(talentRequest: $talentRequest) {
      id
      fullName
      email
      department {
        id
      }
      jobTitle
      additionalComments
      hrAdvisorEmail
    }
  }
`);

const RequestForm_SearchRequestDataQuery = graphql(/* GraphQL */ `
  query RequestForm_SearchRequestData {
    departments {
      ...RequestFormDepartment
    }
    skills {
      ...RequestFormSkill
    }
    classifications {
      ...RequestFormClassification
    }
    communities {
      ...RequestFormCommunity
    }
    me {
      ...RequestFormDefaultUser
    }
  }
`);

const RequestFormApi = () => {
  const intl = useIntl();
  const [{ data: lookupData, fetching, error }] = useQuery({
    query: RequestForm_SearchRequestDataQuery,
  });

  const [, executeTalentRequestMutation] = useMutation(
    CreateTalentRequest_Mutation,
  );

  const handleCreateTalentRequest = async (data: CreateTalentRequestInput) => {
    const result = await executeTalentRequestMutation({ talentRequest: data });
    if (result.data?.createTalentRequest) {
      return Promise.resolve(result.data?.createTalentRequest);
    }
    return await Promise.reject(new Error(result.error?.toString()));
  };

  return (
    <>
      <SEO
        title={intl.formatMessage({
          defaultMessage: "Request pool candidates",
          id: "u3eefq",
          description: "Page title for the request candidates form page",
        })}
      />
      <Pending fetching={fetching} error={error}>
        <RequestForm
          classificationsQuery={unpackMaybes(lookupData?.classifications)}
          departmentsQuery={unpackMaybes(lookupData?.departments)}
          communitiesQuery={unpackMaybes(lookupData?.communities)}
          skills={unpackMaybes(lookupData?.skills)}
          handleCreateTalentRequest={handleCreateTalentRequest}
          defaultUserQuery={lookupData?.me ?? {}}
        />
      </Pending>
    </>
  );
};

export default RequestFormApi;
