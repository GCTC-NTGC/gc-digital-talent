import NewspaperIcon from "@heroicons/react/24/outline/NewspaperIcon";
import { useIntl } from "react-intl";
import { useQuery } from "urql";

import { ROLE_NAME } from "@gc-digital-talent/auth";
import type { FragmentType } from "@gc-digital-talent/graphql";
import { getFragment, graphql } from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import { navigationMessages } from "@gc-digital-talent/i18n";
import {
  ThrowNotFound,
  Pending,
  Separator,
  Container,
  TableOfContents,
} from "@gc-digital-talent/ui";

import ExperienceAccordionDisplay from "~/components/ExperienceAccordionDisplay/ExperienceAccordionDisplay";
import RequireAuth from "~/components/RequireAuth/RequireAuth";
import useRequiredParams from "~/hooks/useRequiredParams";
import profileMessages from "~/messages/profileMessages";

import DownloadButton from "../DownloadButton";

const AdminCareerExperience_Fragment = graphql(/** GraphQL */ `
  fragment AdminCareerExperience on Experience {
    ...ExperienceAccordionDisplay
  }
`);

interface AdminCareerExperienceProps {
  userId: string;
  query: FragmentType<typeof AdminCareerExperience_Fragment>[];
}

const AdminCareerExperience = ({
  userId,
  query,
}: AdminCareerExperienceProps) => {
  const intl = useIntl();
  const experiences = getFragment(AdminCareerExperience_Fragment, query);

  return (
    <Container className="my-18">
      <TableOfContents.Wrapper>
        <TableOfContents.Navigation>
          <TableOfContents.List>
            <TableOfContents.ListItem>
              <TableOfContents.AnchorLink id="career-experience">
                {intl.formatMessage(navigationMessages.careerExperience)}
              </TableOfContents.AnchorLink>
            </TableOfContents.ListItem>
          </TableOfContents.List>
          <Separator decorative orientation="horizontal" space="xs" />
          <DownloadButton id={userId} />
        </TableOfContents.Navigation>
        <TableOfContents.Content>
          <TableOfContents.Section id="career-experience">
            <ExperienceAccordionDisplay
              headingProps={{
                icon: NewspaperIcon,
                color: "secondary",
                rank: "h2",
              }}
              heading={intl.formatMessage(navigationMessages.careerExperience)}
              description={intl.formatMessage({
                defaultMessage:
                  "This section allows you to browse the nominee's complete career experience. By default, experience is organized by type, however you can choose to see how much experience the nominee has in a particular work stream or type of department using the options provided.",
                id: "xWaE+/",
                description: "Description of a users career experiences",
              })}
              experiencesQuery={experiences}
            />
          </TableOfContents.Section>
        </TableOfContents.Content>
      </TableOfContents.Wrapper>
    </Container>
  );
};

const AdminCareerExperiencePage_Query = graphql(/* GraphQL */ `
  query AdminCareerExperiencePage($id: UUID!) {
    user(id: $id, trashed: WITH) {
      id
      experiences {
        ...AdminCareerExperience
      }
    }
  }
`);

interface RouteParams extends Record<string, string> {
  userId: string;
}

const AdminCareerExperiencePage = () => {
  const intl = useIntl();
  const { userId } = useRequiredParams<RouteParams>("userId");
  const [{ data, fetching, error }] = useQuery({
    query: AdminCareerExperiencePage_Query,
    variables: { id: userId },
  });

  return (
    <Pending fetching={fetching} error={error}>
      {data?.user ? (
        <AdminCareerExperience
          userId={data?.user.id}
          query={unpackMaybes(data?.user.experiences)}
        />
      ) : (
        <ThrowNotFound
          message={intl.formatMessage(profileMessages.userNotFound)}
        />
      )}
    </Pending>
  );
};

export const Component = () => (
  <RequireAuth
    roles={[
      ROLE_NAME.PlatformAdmin,
      ROLE_NAME.CommunityAdmin,
      ROLE_NAME.CommunityRecruiter,
      ROLE_NAME.CommunityTalentCoordinator,
      ROLE_NAME.ProcessOperator,
      ROLE_NAME.DepartmentAdmin,
      ROLE_NAME.DepartmentHRAdvisor,
    ]}
  >
    <AdminCareerExperiencePage />
  </RequireAuth>
);

Component.displayName = "AdminCareerExperiencePage";

export default Component;
