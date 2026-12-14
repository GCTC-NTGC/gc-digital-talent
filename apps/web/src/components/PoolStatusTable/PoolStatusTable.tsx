import type { ColumnDef } from "@tanstack/react-table";
import { createColumnHelper } from "@tanstack/react-table";
import { isPast } from "date-fns/isPast";
import { useIntl } from "react-intl";

import { parseDateTimeUtc } from "@gc-digital-talent/date-helpers";
import type { FragmentType, LocalizedString } from "@gc-digital-talent/graphql";
import {
  ApplicationStatus,
  getFragment,
  graphql,
} from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import { commonMessages } from "@gc-digital-talent/i18n";
import type { GenericLocalizedEnum } from "@gc-digital-talent/i18n";

import type { ChangeDateDialog_PoolCandidateFragment } from "~/components/CandidateDialog/ChangeDateDialog";
import cells from "~/components/Table/cells";
import Table from "~/components/Table/ResponsiveTable/ResponsiveTable";
import { normalizedText } from "~/components/Table/sortingFns";
import useRoutes from "~/hooks/useRoutes";
import processMessages from "~/messages/processMessages";
import type {
  PoolTitleClassification,
  PoolTitleWorkStream,
} from "~/utils/poolUtils";
import { getShortPoolTitleLabel } from "~/utils/poolUtils";

import accessors from "../Table/accessors";
import { expiryCell } from "./cells";
import sortStatus from "./sortStatus";

const isSuspended = (suspendedAt?: string | null): boolean => {
  if (!suspendedAt) return false;

  const suspendedAtDate = parseDateTimeUtc(suspendedAt);
  return isPast(suspendedAtDate);
};

const PoolStatusTable_Fragment = graphql(/* GraphQL */ `
  fragment PoolStatusTable on User {
    id
    firstName
    lastName
    poolCandidates {
      id
      ...ChangeDateDialog_PoolCandidate
      applicationStatusData {
        status {
          value
          label {
            localized
          }
        }
      }
      expiryDate
      suspendedAt
      pool {
        id
        processNumber
        name {
          localized
        }
        classification {
          id
          groupAndLevel
        }
        workStream {
          id
          name {
            localized
          }
        }
      }
    }
  }
`);

interface PoolStatusRowPool {
  id: string;
  processNumber?: string | null;
  name?: LocalizedString | null;
  classification?: PoolTitleClassification | null;
  workStream?: PoolTitleWorkStream | null;
}

interface PoolStatusRowStatus {
  status?: GenericLocalizedEnum<ApplicationStatus> | null;
}

type PoolStatusRow = FragmentType<
  typeof ChangeDateDialog_PoolCandidateFragment
> & {
  id: string;
  expiryDate?: string | null;
  suspendedAt?: string | null;
  applicationStatusData?: PoolStatusRowStatus | null;
  pool: PoolStatusRowPool;
};

const columnHelper = createColumnHelper<PoolStatusRow>();

interface PoolStatusTableProps {
  currentPoolId?: string;
  onlyRecruitmentProcesses?: boolean;
  userQuery: FragmentType<typeof PoolStatusTable_Fragment>;
}

const PoolStatusTable = ({
  currentPoolId,
  userQuery,
  onlyRecruitmentProcesses = false,
}: PoolStatusTableProps) => {
  const intl = useIntl();
  const paths = useRoutes();
  const user = getFragment(PoolStatusTable_Fragment, userQuery);

  const columns = [
    columnHelper.accessor(
      (row) =>
        getShortPoolTitleLabel(intl, {
          workStream: row.pool.workStream,
          name: row.pool.name,
          classification: row.pool.classification,
        }),
      {
        id: "pool",
        meta: {
          isRowTitle: true,
        },
        sortingFn: normalizedText,
        enableHiding: false,
        cell: ({ row: { original: candidate }, getValue }) =>
          cells.view(paths.poolView(candidate.pool.id), getValue()),
        header: intl.formatMessage({
          defaultMessage: "Pool",
          id: "icYqDt",
          description:
            "Title of the 'Pool' column for the table on view-user page",
        }),
      },
    ),
    columnHelper.accessor(({ pool }) => pool.processNumber, {
      id: "processNumber",
      enableHiding: false,
      header: intl.formatMessage(processMessages.processNumber),
    }),
    columnHelper.accessor(
      (row) =>
        row.applicationStatusData?.status?.label?.localized ??
        intl.formatMessage(commonMessages.notAvailable),
      {
        id: "status",
        enableHiding: false,
        header: intl.formatMessage(commonMessages.status),
        sortingFn: ({ original: a }, { original: b }) =>
          sortStatus(
            a.applicationStatusData?.status?.value,
            b.applicationStatusData?.status?.value,
          ),
      },
    ),
    columnHelper.accessor(
      (row) =>
        isSuspended(row.suspendedAt)
          ? intl.formatMessage({
              defaultMessage: "Not interested",
              id: "iggSb/",
              description: "Status message if the application is suspended",
            })
          : intl.formatMessage({
              defaultMessage: "Open to job offers",
              id: "y4bRNU",
              description: "Status message if the application is not suspended",
            }),
      {
        id: "availability",
        enableHiding: false,
        header: intl.formatMessage({
          defaultMessage: "Interest in job offers",
          id: "a49DTz",
          description: "Interest in job offers label",
        }),
      },
    ),
    columnHelper.accessor(
      ({ pool: { workStream } }) =>
        workStream?.name?.localized ??
        intl.formatMessage(commonMessages.notAvailable),
      {
        id: "application",
        enableHiding: false,
        sortingFn: normalizedText,
        cell: ({ row: { original: candidate }, getValue }) =>
          cells.view(
            paths.poolCandidateApplication(candidate.id),
            intl.formatMessage(
              {
                defaultMessage: "{stream} application",
                id: "jcWDLK",
                description:
                  "Link text to view an application to a specific pool stream",
              },
              {
                stream: getValue(),
              },
            ),
          ),
        header: intl.formatMessage({
          defaultMessage: "Application",
          id: "cF8idC",
          description: "Label for the application link column",
        }),
      },
    ),
    columnHelper.accessor((row) => accessors.date(row.expiryDate), {
      id: "expiryDate",
      enableHiding: false,
      sortingFn: "datetime",
      cell: ({ row: { original: candidate } }) =>
        expiryCell(candidate, {
          firstName: user.firstName,
          lastName: user.lastName,
        }),
      header: intl.formatMessage(commonMessages.expiryDate),
    }),
  ] as ColumnDef<PoolStatusRow>[];

  let data = unpackMaybes(user.poolCandidates);
  if (currentPoolId) {
    data = data.filter(
      (poolCandidates) => poolCandidates.pool.id != currentPoolId,
    );
  }
  if (onlyRecruitmentProcesses) {
    data = data.filter(
      ({ applicationStatusData }) =>
        applicationStatusData?.status?.value === ApplicationStatus.Qualified,
    );
  }

  return (
    <Table<PoolStatusRow>
      caption={intl.formatMessage({
        defaultMessage: "Pool information",
        id: "ptOxLJ",
        description: "Title for pool information",
      })}
      data={data}
      columns={columns}
      urlSync={false}
      sort={{
        internal: true,
        initialState: [
          {
            id: "status",
            desc: false,
          },
        ],
      }}
      nullMessage={{
        description: intl.formatMessage({
          defaultMessage: "This user is not in any pools yet",
          id: "W58QTT",
          description:
            "Message on view-user page that the user is not in any pools",
        }),
      }}
    />
  );
};

export default PoolStatusTable;
