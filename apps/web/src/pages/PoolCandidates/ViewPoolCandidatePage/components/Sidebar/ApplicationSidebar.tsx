import { useIntl } from "react-intl";

import type { FragmentType } from "@gc-digital-talent/graphql";
import { getFragment, graphql } from "@gc-digital-talent/graphql";
import { Card, Heading, Link } from "@gc-digital-talent/ui";

import useRoutes from "~/hooks/useRoutes";
import { getFullNameLabel } from "~/utils/nameUtils";

import CandidateNavigation from "../CandidateNavigation/CandidateNavigation";
import ApplicantContactInformation from "./ApplicantContactInformation";
import ApplicationBookmarkFlag from "./ApplicationBookmarkFlag";
import DownloadButton from "./ApplicationDownloadButton";
import ApplicationNotes from "./ApplicationNotes";
import ApplicationStatusMeta from "./ApplicationStatusMeta/ApplicationStatusMeta";
import ApplicationStatusDialog from "./Dialog/ApplicationStatusDialog/ApplicationStatusDialog";

export const ApplicationSidebar_Fragment = graphql(/** GraphQL **/ `
  fragment ApplicationSidebar on PoolCandidate {
    id
    user {
      id
      firstName
      lastName
    }
    ...ApplicationDownloadButton
    ...ApplicationStatusDialog
    ...ApplicationStatusMeta
    ...ApplicantContactInformation
    ...ApplicationBookmarkFlag
    ...ApplicationNotes
  }
`);

interface ApplicationSidebarProps {
  query: FragmentType<typeof ApplicationSidebar_Fragment>;
}

const ApplicationSidebar = ({ query }: ApplicationSidebarProps) => {
  const intl = useIntl();
  const paths = useRoutes();
  const application = getFragment(ApplicationSidebar_Fragment, query);

  return (
    <>
      <Card className="mb-3 flex flex-col gap-y-6">
        <div className="flex justify-between gap-3">
          <div className="grow">
            <Heading rank="h2" size="h6" className="my-0">
              <Link
                mode="inline"
                color="black"
                href={paths.userView(application.user.id)}
              >
                {getFullNameLabel(
                  application.user.firstName,
                  application.user.lastName,
                  intl,
                )}
              </Link>
            </Heading>
          </div>
          <div className="shrink-0">
            <DownloadButton query={application} />
          </div>
        </div>
        <Card.Separator />
        <ApplicationStatusDialog query={application} />
        <ApplicationStatusMeta query={application} />
        <Card.Separator />
        <ApplicantContactInformation query={application} />
        <Card.Separator />
        <ApplicationBookmarkFlag query={application} />
        <Card.Separator />
        <ApplicationNotes query={application} />
      </Card>
      <CandidateNavigation candidateId={application.id} />
    </>
  );
};

export default ApplicationSidebar;
