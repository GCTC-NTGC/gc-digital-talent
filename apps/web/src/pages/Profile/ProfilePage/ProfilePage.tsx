import InformationCircleIcon from "@heroicons/react/24/outline/InformationCircleIcon";
import { Suspense } from "react";
import { defineMessage, useIntl } from "react-intl";
import { Await, useLoaderData } from "react-router";
import { useMutation, useQuery, type OperationContext } from "urql";

import { ROLE_NAME } from "@gc-digital-talent/auth";
import {
  getFragment,
  graphql,
  type FragmentType,
} from "@gc-digital-talent/graphql";
import { navigationMessages, uiMessages } from "@gc-digital-talent/i18n";
import { useLocalStorage } from "@gc-digital-talent/storage";
import {
  Link,
  Loading,
  Notice,
  Pending,
  Separator,
  TableOfContents,
  ThrowNotFound,
} from "@gc-digital-talent/ui";

import CitizenVeteranPriority from "~/components/Profile/components/CitizenVeteranPriority/CitizenVeteranPriority";
import DiversityEquityInclusion from "~/components/Profile/components/DiversityEquityInclusion/DiversityEquityInclusion";
import LanguageProfile from "~/components/Profile/components/LanguageProfile/LanguageProfile";
import WorkPreferences from "~/components/Profile/components/WorkPreferences/WorkPreferences";
import type { SectionProps } from "~/components/Profile/types";
import { getSectionTitle } from "~/components/Profile/utils";
import RequireAuth from "~/components/RequireAuth/RequireAuth";
import { PAGE_SECTION_ID } from "~/constants/sections/userProfile";
import { KEY_NEW_USER_LANGUAGE_PRESET } from "~/constants/storageKeys";
import useRoutes from "~/hooks/useRoutes";
import profileMessages from "~/messages/profileMessages";
import { getUrl } from "~/utils/pscQuestionnaire";

const ProfileUpdateUser_Mutation = graphql(/* GraphQL */ `
  mutation UpdateUserAsUser($id: ID!, $user: UpdateUserAsUserInput!) {
    updateUserAsUser(id: $id, user: $user) {
      id
    }
  }
`);

export const handle = {
  pageTitle: defineMessage(navigationMessages.profilePage),
};

export const UserProfile_Fragment = graphql(/* GraphQL */ `
  fragment UserProfile on User {
    isVerifiedGovEmployee
    ...ProfileWorkPreferences
    ...ProfileDiversityEquityInclusion
    ...ProfileCitizenVeteranPriority
    ...ProfileLanguageProfile
  }
`);

export interface ProfilePageProps {
  userQuery: FragmentType<typeof UserProfile_Fragment>;
}

export const clientLoader = () => ({
  pscQuestionnaireUrl: getUrl().catch(() => null),
});

export const ProfileForm = ({ userQuery }: ProfilePageProps) => {
  const intl = useIntl();
  const paths = useRoutes();
  const user = getFragment(UserProfile_Fragment, userQuery);

  const [languagePresetNoticeIsVisible, setLanguagePresetNoticeIsVisible] =
    useLocalStorage<boolean>(KEY_NEW_USER_LANGUAGE_PRESET, false);

  const [{ fetching: isUpdating }, executeUpdateMutation] = useMutation(
    ProfileUpdateUser_Mutation,
  );

  const handleUpdate: SectionProps["onUpdate"] = async (userId, userData) => {
    return executeUpdateMutation({
      id: userId,
      user: userData,
    }).then((res) => {
      return res.data?.updateUserAsUser;
    });
  };
  const { pscQuestionnaireUrl } = useLoaderData<typeof clientLoader>();

  const sectionProps = {
    query: user,
    isUpdating,
    onUpdate: handleUpdate,
    pool: null,
  };

  return (
    <TableOfContents.Wrapper>
      <TableOfContents.Navigation>
        <TableOfContents.List>
          <TableOfContents.ListItem>
            <TableOfContents.AnchorLink id={PAGE_SECTION_ID.WORK_PREFERENCES}>
              {intl.formatMessage(getSectionTitle("work"))}
            </TableOfContents.AnchorLink>
          </TableOfContents.ListItem>
          <TableOfContents.ListItem>
            <TableOfContents.AnchorLink id={PAGE_SECTION_ID.DEI}>
              {intl.formatMessage(getSectionTitle("dei"))}
            </TableOfContents.AnchorLink>
          </TableOfContents.ListItem>
          <TableOfContents.ListItem>
            <TableOfContents.AnchorLink
              id={PAGE_SECTION_ID.CITIZEN_VETERAN_PRIORITY}
            >
              {intl.formatMessage(getSectionTitle("citizen-veteran-priority"))}
            </TableOfContents.AnchorLink>
          </TableOfContents.ListItem>
          <TableOfContents.ListItem>
            <TableOfContents.AnchorLink id={PAGE_SECTION_ID.LANGUAGE}>
              {intl.formatMessage(getSectionTitle("language"))}
            </TableOfContents.AnchorLink>
          </TableOfContents.ListItem>
        </TableOfContents.List>
        <Separator space="sm" />
        <div className="flex flex-col gap-y-3">
          <Link href={paths.employeeVerification()}>
            {intl.formatMessage(navigationMessages.employeeProfileGC)}
          </Link>
          <Link href={paths.accountSettings()}>
            {intl.formatMessage(navigationMessages.accountSettings)}
          </Link>
        </div>
      </TableOfContents.Navigation>
      <TableOfContents.Content>
        <div className="flex flex-col gap-y-18">
          <TableOfContents.Section id={PAGE_SECTION_ID.WORK_PREFERENCES}>
            <WorkPreferences {...sectionProps} />
          </TableOfContents.Section>
          <TableOfContents.Section id={PAGE_SECTION_ID.DEI}>
            <DiversityEquityInclusion {...sectionProps} />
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
                    <Notice.Root mode="inline" className="mt-6">
                      <Notice.Title icon={InformationCircleIcon} as="h2">
                        {intl.formatMessage({
                          defaultMessage:
                            "Public Service Commission (PSC) Diversity Questionnaire",
                          id: "LN3Xj2",
                          description: "PSC Questionnaire title",
                        })}
                      </Notice.Title>
                      <Notice.Content>
                        <p className="mb-6">
                          {intl.formatMessage({
                            defaultMessage:
                              "Help the PSC understand who applies to federal public service jobs and whether that reflects Canada’s diversity.",
                            id: "5lMOHk",
                            description: "PSC Questionnaire description 1",
                          })}
                        </p>
                        <p>
                          {intl.formatMessage({
                            defaultMessage:
                              "Participation is voluntary and confidential and will only take a few minutes.",
                            id: "vInWZ3",
                            description: "PSC Questionnaire description 2",
                          })}
                        </p>
                      </Notice.Content>
                      <Notice.Actions>
                        <Link mode="inline" color="black" href={url} external>
                          {intl.formatMessage({
                            defaultMessage:
                              "Public Service Commission Diversity Questionnaire",
                            id: "l13uC0",
                            description: "PSC Questionnaire action link",
                          })}
                        </Link>
                      </Notice.Actions>
                    </Notice.Root>
                  ) : null
                }
              </Await>
            </Suspense>
          </TableOfContents.Section>
          <TableOfContents.Section
            id={PAGE_SECTION_ID.CITIZEN_VETERAN_PRIORITY}
          >
            <CitizenVeteranPriority {...sectionProps} />
          </TableOfContents.Section>
          <TableOfContents.Section id={PAGE_SECTION_ID.LANGUAGE}>
            <LanguageProfile
              languagePresetNoticeIsVisible={languagePresetNoticeIsVisible}
              setLanguagePresetNoticeIsVisible={
                setLanguagePresetNoticeIsVisible
              }
              {...sectionProps}
            />
          </TableOfContents.Section>
        </div>
      </TableOfContents.Content>
    </TableOfContents.Wrapper>
  );
};

const ProfileUser_Query = graphql(/* GraphQL */ `
  query ProfileUser {
    me {
      ...UserProfile
    }
  }
`);

const context: Partial<OperationContext> = {
  requestPolicy: "cache-and-network",
};

const ProfilePage = () => {
  const intl = useIntl();
  const [{ data, fetching, error }] = useQuery({
    query: ProfileUser_Query,
    context,
  });

  return (
    <Pending fetching={fetching} error={error}>
      {data?.me ? (
        <ProfileForm userQuery={data?.me} />
      ) : (
        <ThrowNotFound
          message={intl.formatMessage(profileMessages.userNotFound)}
        />
      )}
    </Pending>
  );
};

export const Component = () => (
  <RequireAuth roles={[ROLE_NAME.Applicant]}>
    <ProfilePage />
  </RequireAuth>
);

Component.displayName = "ProfilePage";

export default ProfilePage;
