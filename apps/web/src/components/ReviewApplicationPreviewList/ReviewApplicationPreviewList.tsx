import PencilSquareIcon from "@heroicons/react/24/outline/PencilSquareIcon";
import type { RefObject } from "react";
import { useIntl } from "react-intl";

import type { FragmentType } from "@gc-digital-talent/graphql";
import {
  CandidateStatus,
  getFragment,
  graphql,
} from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import {
  localizedString,
  commonMessages,
  ENUM_SORT_ORDER,
} from "@gc-digital-talent/i18n";
import type { PreviewMetaData } from "@gc-digital-talent/ui";
import { PreviewList, Notice } from "@gc-digital-talent/ui";

import useRoutes from "~/hooks/useRoutes";
import { wrapAbbr } from "~/utils/nameUtils";
import { candidateStatusChip } from "~/utils/poolCandidate";

import { ApplicationDate } from "./MetadataDate";
import ReviewApplicationDialog from "./ReviewApplicationDialog";

const ReviewApplicationPreviewList_Fragment = graphql(/* GraphQL */ `
  fragment ReviewApplicationPreviewList on PoolCandidate {
    ...ReviewApplicationDialog
    id
    submittedAt
    statusUpdatedAt
    candidateStatus {
      value
      label {
        localized
      }
    }
    isSpecialApplication
    specialApplicationClosingDate
    isDashboardViewable
    pool {
      id
      name {
        localized
      }
      classification {
        groupAndLevel
      }
      closingDate
    }
  }
`);

interface ReviewApplicationPreviewListProps {
  applicationsQuery: FragmentType<
    typeof ReviewApplicationPreviewList_Fragment
  >[];
  filterForDashboardViewable?: boolean;
  fallbackFocusRef?: RefObject<HTMLElement | null>;
  doNotSort?: boolean;
}

const ReviewApplicationPreviewList = ({
  applicationsQuery,
  doNotSort,
  filterForDashboardViewable,
  fallbackFocusRef,
}: ReviewApplicationPreviewListProps) => {
  const intl = useIntl();
  const paths = useRoutes();

  const applications = getFragment(
    ReviewApplicationPreviewList_Fragment,
    applicationsQuery,
  );

  const sortedApplications = !doNotSort
    ? unpackMaybes(applications).toSorted(
        (a, b) =>
          ENUM_SORT_ORDER.CANDIDATE_STATUS.indexOf(
            a?.candidateStatus?.value ?? null,
          ) -
          ENUM_SORT_ORDER.CANDIDATE_STATUS.indexOf(
            b?.candidateStatus?.value ?? null,
          ),
      )
    : applications;

  const viewableAndSortedApplications = filterForDashboardViewable
    ? sortedApplications.filter(
        (application) => application.isDashboardViewable,
      )
    : sortedApplications;

  return (
    <>
      {viewableAndSortedApplications.length ? (
        <PreviewList.Root>
          {viewableAndSortedApplications.map((application) => {
            const {
              id,
              pool,
              submittedAt,
              statusUpdatedAt,
              candidateStatus,
              isSpecialApplication,
              specialApplicationClosingDate,
            } = application;

            const statusChip = candidateStatusChip(candidateStatus);

            let applicationMetadata: PreviewMetaData[] = [];
            if (statusChip) {
              applicationMetadata = [
                {
                  key: "status",
                  type: "chip",
                  color: statusChip.color,
                  children: statusChip.label,
                },
              ];
            }

            applicationMetadata = [
              ...applicationMetadata,
              {
                key: "classification",
                type: "text",
                children: pool?.classification
                  ? wrapAbbr(pool.classification.groupAndLevel, intl)
                  : intl.formatMessage(commonMessages.notFound),
              },
              {
                key: "date",
                type: "text",
                children: (
                  <ApplicationDate
                    closingDate={pool?.closingDate}
                    submittedAt={submittedAt}
                    assessedDate={statusUpdatedAt}
                    status={candidateStatus?.value}
                    isSpecialApplication={isSpecialApplication}
                    specialApplicationClosingDate={
                      specialApplicationClosingDate
                    }
                  />
                ),
              },
            ];

            return (
              <PreviewList.Item
                key={id}
                title={
                  pool.name?.localized
                    ? intl.formatMessage(
                        {
                          defaultMessage:
                            "<hidden>Application for </hidden>{poolName}",
                          id: "LC1Rsg",
                          description:
                            "Text before application pool name in application preview list.",
                        },
                        {
                          poolName: pool.name.localized,
                        },
                      )
                    : intl.formatMessage(commonMessages.notFound)
                }
                metaData={applicationMetadata}
                action={
                  <>
                    {candidateStatus?.value === CandidateStatus.Draft ? (
                      <PreviewList.Link
                        href={paths.application(application.id)}
                        label={intl.formatMessage(
                          {
                            defaultMessage:
                              "Continue application<hidden> for {poolName}</hidden>",
                            id: "GjL/7z",
                            description: "Label for continue application link",
                          },
                          {
                            poolName: localizedString(pool.name?.localized, {
                              intl,
                              fallback: intl.formatMessage(
                                commonMessages.notFound,
                              ),
                            }),
                          },
                        )}
                        icon={PencilSquareIcon}
                      />
                    ) : (
                      <ReviewApplicationDialog
                        applicationQuery={application}
                        filterForDashboardViewable={filterForDashboardViewable}
                        fallbackFocusRef={fallbackFocusRef}
                      />
                    )}
                  </>
                }
                headingAs="h4"
              />
            );
          })}
        </PreviewList.Root>
      ) : (
        <Notice.Root className="text-center">
          <Notice.Title>
            {filterForDashboardViewable
              ? intl.formatMessage({
                  defaultMessage:
                    "You don't have any applications on your dashboard at the moment.",
                  id: "G1+Rz+",
                  description:
                    "Title for notice when there are no applications in the dashboard",
                })
              : intl.formatMessage({
                  defaultMessage:
                    "You don't have any active applications at the moment.",
                  id: "Y93ht7",
                  description:
                    "Title for notice when there are no applications",
                })}
          </Notice.Title>
          <Notice.Content>
            <p>
              {filterForDashboardViewable
                ? intl.formatMessage({
                    defaultMessage: `You can start a new application by visiting the "Browse jobs" page or re-add applications to your dashboard from your “Applications” page.`,
                    id: "IYUqNY",
                    description:
                      "Body for notice when there are no applications in the dashboard",
                  })
                : intl.formatMessage({
                    defaultMessage: `You can start a new application by visiting the "Browse jobs" page and selecting an opportunity.`,
                    id: "0K7Upw",
                    description:
                      "Body for notice when there are no applications",
                  })}
            </p>
          </Notice.Content>
        </Notice.Root>
      )}
    </>
  );
};

export default ReviewApplicationPreviewList;
