import { Suspense, useEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { Await, useLoaderData, useLocation } from "react-router";
import type { OperationContext } from "urql";
import { useQuery } from "urql";

import { ROLE_NAME } from "@gc-digital-talent/auth";
import { useFeatureFlags } from "@gc-digital-talent/env";
import type { ApplicantDashboardQuery } from "@gc-digital-talent/graphql";
import { graphql, getFragment } from "@gc-digital-talent/graphql";
import { NotFoundError } from "@gc-digital-talent/helpers";
import {
  commonMessages,
  navigationMessages,
  uiMessages,
} from "@gc-digital-talent/i18n";
import {
  getFromLocalStorage,
  useLocalStorage,
} from "@gc-digital-talent/storage";
import {
  Pending,
  ResourceBlock,
  NotFound,
  Ul,
  Loading,
} from "@gc-digital-talent/ui";

import Hero from "~/components/Hero";
import MigrationNotPossibleNotice from "~/components/InAppMigration/MigrationNotPossibleNotice";
import MigrationPossibleNotice from "~/components/InAppMigration/MigrationPossibleNotice";
import RequireAuth from "~/components/RequireAuth/RequireAuth";
import SEO from "~/components/SEO/SEO";
import StatusItem from "~/components/StatusItem/StatusItem";
import { PAGE_SECTION_ID } from "~/constants/sections/applicantDashboard";
import {
  KEY_NEW_USER_LANGUAGE_PRESET,
  KEY_NEW_USER_MIGRATION_NOTICE,
} from "~/constants/storageKeys";
import useBreadcrumbs from "~/hooks/useBreadcrumbs";
import useRoutes from "~/hooks/useRoutes";
import messages from "~/messages/profileMessages";
import { getFullNameHtml } from "~/utils/nameUtils";
import { getUrl } from "~/utils/pscQuestionnaire";
import { hasEmptyRequiredFields as careerDevelopmentHasEmptyRequiredFields } from "~/validators/employeeProfile/careerDevelopment";
import {
  languageInformationSectionHasEmptyRequiredFields,
  workPreferencesSectionHasEmptyRequiredFields,
  priorityEntitlementsHasEmptyRequiredFields,
} from "~/validators/profile";

import ApplicantDashboardProvider from "./ApplicantDashboardProvider";
import ApplicationsProcessesTaskCard from "./components/ApplicationsProcessesTaskCard";
import CareerDevelopmentTaskCard from "./components/CareerDevelopmentTaskCard";
import TalentManagementTaskCard from "./components/TalentManagementTaskCard";
import { ACCORDION_ID } from "./constants";

export const ApplicantDashboardPage_Fragment = graphql(/* GraphQL */ `
  fragment ApplicantDashboardPage on User {
    firstName
    lastName
    isGovEmployee
    isVerifiedGovEmployee
    hasPriorityEntitlement
    priorityNumber
    telephone
    email
    preferredLang {
      value
      label {
        localized
      }
    }
    preferredLanguageForInterview {
      value
      label {
        localized
      }
    }
    preferredLanguageForExam {
      value
      label {
        localized
      }
    }
    citizenship {
      value
      label {
        localized
      }
    }
    armedForcesStatus {
      value
      label {
        localized
      }
    }
    employeeProfile {
      lateralMoveInterest
      promotionMoveInterest
      eligibleRetirementYear
      eligibleRetirementYearKnown
      mentorshipStatus {
        label {
          localized
        }
        value
      }
      execInterest
      execCoachingStatus {
        label {
          localized
        }
        value
      }
      communityInterests {
        id
      }
    }
    lookingForEnglish
    lookingForFrench
    lookingForBilingual
    estimatedLanguageAbility {
      value
      label {
        en
        fr
      }
    }
    firstOfficialLanguage {
      value
      label {
        en
        fr
      }
    }
    secondLanguageExamCompleted
    secondLanguageExamValidity
    writtenLevel {
      value
      label {
        en
        fr
      }
    }
    comprehensionLevel {
      value
      label {
        en
        fr
      }
    }
    verbalLevel {
      value
      label {
        en
        fr
      }
    }
    userSkills {
      id
    }
    acceptedOperationalRequirements {
      value
      label {
        en
        fr
      }
    }
    positionDuration
    locationPreferences {
      value
      label {
        en
        fr
      }
    }
    flexibleWorkLocations {
      value
      label {
        en
        fr
      }
    }
    locationExemptions
    currentCity
    currentProvince {
      value
      label {
        en
        fr
      }
    }
    experiences {
      id
    }
    talentNominationsAsSubmitter {
      id
    }
    talentRequests {
      id
    }
    ...TalentManagementTaskCard
    ...ApplicationsProcessesTaskCard
    ...CareerDevelopmentTaskCardUser
  }
`);

interface DashboardPageProps {
  applicantDashboardQuery: ApplicantDashboardQuery;
  canMigrateMyAccount: boolean;
}

export const clientLoader = () => ({
  pscQuestionnaireUrl: getUrl().catch(() => null),
});

export const DashboardPage = ({
  applicantDashboardQuery,
  canMigrateMyAccount,
}: DashboardPageProps) => {
  const intl = useIntl();
  const paths = useRoutes();
  const featureFlags = useFeatureFlags();
  const { pscQuestionnaireUrl } = useLoaderData<typeof clientLoader>();

  const crumbs = useBreadcrumbs({
    crumbs: [
      {
        label: intl.formatMessage(navigationMessages.applicantDashboard),
        url: paths.applicantDashboard(),
      },
    ],
  });

  const newUserLanguagePresetFlagIsSet = getFromLocalStorage<boolean>(
    KEY_NEW_USER_LANGUAGE_PRESET,
    false,
  );

  const [migrationNoticeIsVisible, setMigrationNoticeIsVisible] =
    useLocalStorage<boolean>(KEY_NEW_USER_MIGRATION_NOTICE, false);

  const currentUser = getFragment(
    ApplicantDashboardPage_Fragment,
    applicantDashboardQuery.me,
  );

  if (!currentUser) {
    throw new NotFoundError();
  }

  const communityInterests =
    currentUser.employeeProfile?.communityInterests ?? [];

  const displayTalentManagementTaskCard =
    !!currentUser?.talentNominationsAsSubmitter?.length ||
    !!currentUser?.talentRequests?.length;

  const personalInformationState =
    workPreferencesSectionHasEmptyRequiredFields(currentUser) ||
    languageInformationSectionHasEmptyRequiredFields(currentUser) ||
    newUserLanguagePresetFlagIsSet ||
    priorityEntitlementsHasEmptyRequiredFields(currentUser)
      ? "error"
      : "success";

  const careerExperienceState =
    currentUser.experiences && currentUser.experiences?.length > 0
      ? "success"
      : "error";

  const skillsPortfolioState =
    currentUser.userSkills && currentUser.userSkills?.length > 0
      ? "success"
      : "optional";

  const employeeVerificationState = currentUser.isVerifiedGovEmployee
    ? "success"
    : "not done";

  const functionalCommunitiesState =
    communityInterests.length > 0 ? "success" : "optional";

  const stateDescriptions = {
    error: commonMessages.incomplete,
    success: commonMessages.complete,
    optional: commonMessages.missingOptionalInformation,
    "not done": commonMessages.notProvided,
    locked: commonMessages.notAvailable,
  };

  const careerPlanningState = !currentUser.isVerifiedGovEmployee
    ? "locked"
    : careerDevelopmentHasEmptyRequiredFields(currentUser.employeeProfile ?? {})
      ? "error"
      : "success";

  return (
    <>
      <SEO
        title={intl.formatMessage(navigationMessages.applicantDashboard)}
        description={intl.formatMessage({
          defaultMessage:
            "Track job applications and manage your applicant information, including career experience, skills portfolio, and more.",
          id: "zsjK3M",
          description: "Subtitle for applicant dashboard",
        })}
      />
      <Hero
        title={intl.formatMessage(
          {
            defaultMessage:
              "Welcome back<hidden> to your applicant dashboard</hidden>, {name}",
            id: "bw4CAS",
            description:
              "Title for applicant dashboard on the talent cloud admin portal.",
          },
          {
            name: currentUser
              ? getFullNameHtml(
                  currentUser.firstName,
                  currentUser.lastName,
                  intl,
                )
              : intl.formatMessage(commonMessages.notAvailable),
          },
        )}
        subtitle={intl.formatMessage({
          defaultMessage:
            "Track job applications and manage your applicant information, including career experience, skills portfolio, and more.",
          id: "zsjK3M",
          description: "Subtitle for applicant dashboard",
        })}
        crumbs={crumbs}
        overlap
      >
        <div className="mt-12 mb-18">
          <div className="flex flex-col gap-6 xs:flex-row">
            <div className="flex flex-col gap-6">
              {featureFlags.authInAppMigration && migrationNoticeIsVisible ? (
                canMigrateMyAccount ? (
                  <MigrationPossibleNotice
                    onDismiss={() => setMigrationNoticeIsVisible(false)}
                  />
                ) : (
                  <MigrationNotPossibleNotice
                    onDismiss={() => setMigrationNoticeIsVisible(false)}
                  />
                )
              ) : null}
              <ApplicationsProcessesTaskCard
                applicationsProcessesTaskCardQuery={currentUser}
              />
              {currentUser?.employeeProfile ? (
                <CareerDevelopmentTaskCard
                  userQuery={currentUser}
                  optionsQuery={applicantDashboardQuery}
                />
              ) : null}
              {displayTalentManagementTaskCard ? (
                <TalentManagementTaskCard
                  talentManagementTaskCardQuery={currentUser}
                />
              ) : null}
            </div>
            <div className="flex shrink-0 flex-col gap-6 xs:max-w-84">
              <ResourceBlock.Root
                headingColor="warning"
                headingAs="h2"
                title={intl.formatMessage({
                  defaultMessage: "Your account",
                  id: "CBedVL",
                  description: "Nav menu trigger for account links sub menu",
                })}
              >
                <ResourceBlock.RawContentItem
                  title={intl.formatMessage({
                    defaultMessage: "Applicant profile",
                    id: "zn0wg9",
                    description: "Title of a resource card with profile links",
                  })}
                  as="h3"
                >
                  <Ul unStyled space="sm" className="mt-3">
                    <li>
                      <StatusItem
                        status={personalInformationState}
                        title={intl.formatMessage(
                          navigationMessages.profilePage,
                        )}
                        hiddenContextPrefix={intl.formatMessage(
                          stateDescriptions[personalInformationState],
                        )}
                        href={paths.profile()}
                        asListItem={false}
                      />
                    </li>
                    <li>
                      <StatusItem
                        status={careerExperienceState}
                        title={intl.formatMessage(
                          navigationMessages.careerExperience,
                        )}
                        hiddenContextPrefix={intl.formatMessage(
                          stateDescriptions[careerExperienceState],
                        )}
                        href={paths.careerTimeline()}
                        asListItem={false}
                      />
                    </li>
                    <li>
                      <StatusItem
                        status={skillsPortfolioState}
                        title={intl.formatMessage(
                          navigationMessages.skillPortfolio,
                        )}
                        hiddenContextPrefix={intl.formatMessage(
                          stateDescriptions[skillsPortfolioState],
                        )}
                        href={paths.skillPortfolio()}
                        asListItem={false}
                      />
                    </li>
                  </Ul>
                </ResourceBlock.RawContentItem>

                <ResourceBlock.RawContentItem
                  title={intl.formatMessage(
                    navigationMessages.employeeProfileGC,
                  )}
                  as="h3"
                >
                  <Ul unStyled space="sm" className="mt-3">
                    <li>
                      <StatusItem
                        status={employeeVerificationState}
                        title={intl.formatMessage(
                          commonMessages.employeeVerification,
                        )}
                        hiddenContextPrefix={intl.formatMessage(
                          stateDescriptions[employeeVerificationState],
                        )}
                        href={paths.employeeVerification()}
                        asListItem={false}
                      />
                    </li>
                    <li>
                      {currentUser.isVerifiedGovEmployee ? (
                        // is a verified gov employee

                        <StatusItem
                          status={functionalCommunitiesState}
                          title={intl.formatMessage({
                            defaultMessage: "Functional communities",
                            id: "QuVtMh",
                            description:
                              "Label for functional communities field",
                          })}
                          hiddenContextPrefix={intl.formatMessage(
                            stateDescriptions[functionalCommunitiesState],
                          )}
                          href={paths.employeeProfileFunctionalCommunities()}
                          asListItem={false}
                        />
                      ) : (
                        // is not a verified gov employee
                        <StatusItem
                          status="locked"
                          title={intl.formatMessage({
                            defaultMessage: "Functional communities",
                            id: "QuVtMh",
                            description:
                              "Label for functional communities field",
                          })}
                          hiddenContextPrefix={intl.formatMessage(
                            stateDescriptions.locked,
                          )}
                          href={paths.employeeVerification()}
                          asListItem={false}
                        />
                      )}
                    </li>
                    <li>
                      <StatusItem
                        status={careerPlanningState}
                        title={intl.formatMessage(
                          commonMessages.careerPlanning,
                        )}
                        hiddenContextPrefix={intl.formatMessage(
                          stateDescriptions[careerPlanningState],
                        )}
                        href={paths.careerPlanning()}
                        asListItem={false}
                      />
                    </li>
                  </Ul>
                </ResourceBlock.RawContentItem>

                <ResourceBlock.SingleLinkItem
                  as="h3"
                  title={intl.formatMessage({
                    defaultMessage: "Settings and privacy",
                    id: "6I6YTz",
                    description: "Link to the account settings page",
                  })}
                  href={paths.accountSettings()}
                  description={intl.formatMessage({
                    defaultMessage:
                      "Name, contact info, privacy settings, notifications, and more.",
                    id: "zniUBO",
                    description:
                      "Helper instructions for an 'Account settings' card",
                  })}
                />
              </ResourceBlock.Root>
              <ResourceBlock.Root
                headingColor="error"
                headingAs="h2"
                title={intl.formatMessage({
                  defaultMessage: "Resources",
                  id: "nGSUzp",
                  description: "Card title for a 'resources' card",
                })}
              >
                <Suspense
                  fallback={
                    <Loading inline={true}>
                      {intl.formatMessage(uiMessages.loadingTitle)}
                    </Loading>
                  }
                >
                  <Await resolve={pscQuestionnaireUrl}>
                    {(url) =>
                      url ? (
                        <ResourceBlock.SingleLinkItem
                          as="h3"
                          title={intl.formatMessage({
                            defaultMessage:
                              "Public Service Commission (PSC) Diversity Questionnaire",
                            id: "FsiL8t",
                            description:
                              "Link for the 'Public Service Commission Diversity Questionnaire' card",
                          })}
                          href={url}
                          description={intl.formatMessage({
                            defaultMessage:
                              "Help the PSC understand who applies to federal public service jobs and whether that reflects Canada’s diversity.",
                            id: "4fuB22",
                            description:
                              "the 'Public Service Commission Diversity Questionnaire' tool description",
                          })}
                          external
                        />
                      ) : null
                    }
                  </Await>
                </Suspense>
                <ResourceBlock.SingleLinkItem
                  as="h3"
                  title={intl.formatMessage({
                    defaultMessage: "Learn about skills",
                    id: "n40Nry",
                    description: "Link for the 'learn about skills' card",
                  })}
                  href={paths.skills()}
                  description={intl.formatMessage({
                    defaultMessage:
                      "Browse a complete list of available skills and learn how they’re organized.",
                    id: "mluvY2",
                    description: "the 'Learn about skills' tool description",
                  })}
                />
                <ResourceBlock.SingleLinkItem
                  as="h3"
                  title={intl.formatMessage({
                    defaultMessage: "Contact support",
                    id: "jRnA1D",
                    description: "Link for the 'contact support' card",
                  })}
                  href={paths.support()}
                  description={intl.formatMessage({
                    defaultMessage:
                      "Questions or need help? Get in touch with our support team and let us know how we can help.",
                    id: "s8ByY4",
                    description: "the 'contact support' tool description",
                  })}
                />
              </ResourceBlock.Root>
            </div>
          </div>
        </div>
      </Hero>
    </>
  );
};

const context: Partial<OperationContext> = {
  additionalTypenames: ["TalentRequest", "OffPlatformRecruitmentProcess"],
};

const ApplicantDashboard_Query = graphql(/* GraphQL */ `
  query ApplicantDashboard {
    me {
      ...ApplicantDashboardPage
    }
    ...CareerDevelopmentTaskCardOptions
    canMigrateMyAccount
  }
`);

export const ApplicantDashboardPageApi = () => {
  const intl = useIntl();
  const { hash } = useLocation();
  const [{ data, fetching, error }] = useQuery({
    query: ApplicantDashboard_Query,
    context,
  });

  // Special behavior when the functional communities section hash is requested
  const isHashFunctionalCommunities =
    hash === `#${PAGE_SECTION_ID.FUNCTIONAL_COMMUNITIES}`;

  // initialize accordion - maybe open at the start
  const [communityAccordionValue, setCommunityAccordionValue] =
    useState<string>(() =>
      isHashFunctionalCommunities ? ACCORDION_ID.FUNCTIONAL_COMMUNITIES : "",
    );

  // a ref so we can focus the accordion trigger
  const communityAccordionRef = useRef<HTMLButtonElement>(null);

  // on page load (and data is available) focus the accordion if requested
  useEffect(() => {
    if (data?.me && isHashFunctionalCommunities) {
      communityAccordionRef.current?.focus();
    }
  }, [data?.me, isHashFunctionalCommunities]);

  return (
    <Pending fetching={fetching} error={error}>
      {data?.me ? (
        <ApplicantDashboardProvider
          initialValue={{
            communityAccordionValue,
            setCommunityAccordionValue,
            communityAccordionRef,
          }}
        >
          <DashboardPage
            applicantDashboardQuery={data}
            canMigrateMyAccount={data.canMigrateMyAccount}
          />
        </ApplicantDashboardProvider>
      ) : (
        <NotFound headingMessage={intl.formatMessage(commonMessages.notFound)}>
          <p>{intl.formatMessage(messages.userNotFound)}</p>
        </NotFound>
      )}
    </Pending>
  );
};

export const Component = () => (
  <RequireAuth roles={[ROLE_NAME.Applicant]}>
    <ApplicantDashboardPageApi />
  </RequireAuth>
);
Component.displayName = "ApplicantDashboardPage";

export default Component;
