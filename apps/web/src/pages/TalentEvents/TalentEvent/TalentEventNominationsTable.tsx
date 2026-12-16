import type { ColumnDef } from "@tanstack/react-table";
import { createColumnHelper } from "@tanstack/react-table";
import { useIntl } from "react-intl";
import { useMutation } from "urql";

import type {
  FragmentType,
  TalentEventNominationsTableFragment as TalentEventNominationsTableFragmentType,
} from "@gc-digital-talent/graphql";
import { getFragment, graphql } from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import {
  localizedString,
  commonMessages,
  errorMessages,
} from "@gc-digital-talent/i18n";
import { toast } from "@gc-digital-talent/toast";

import accessors from "~/components/Table/accessors";
import cells from "~/components/Table/cells";
import Table from "~/components/Table/ResponsiveTable/ResponsiveTable";
import { rowSelectCell } from "~/components/Table/ResponsiveTable/RowSelection";
import { normalizedText } from "~/components/Table/sortingFns";
import useRoutes from "~/hooks/useRoutes";
import useSelectedRows from "~/hooks/useSelectedRows";
import adminMessages from "~/messages/adminMessages";
import messages from "~/messages/talentNominationMessages";
import { getFullNameLabel } from "~/utils/nameUtils";
import { getSortedNominatorNames } from "~/utils/talentNominations";

import {
  nomineeNameCell,
  removeDuplicateIds,
  statusCell,
  typesAccessor,
} from "./util";

const TalentEventNominationsTable_Fragment = graphql(/* GraphQL */ `
  fragment TalentEventNominationsTable on TalentNominationGroup {
    id
    createdAt
    advancementNominationCount
    lateralMovementNominationCount
    developmentProgramsNominationCount
    status {
      value
      label {
        localized
      }
    }
    nominee {
      id
      firstName
      lastName
      department {
        name {
          localized
        }
      }
    }
    nominations {
      id
      nominatorFallbackName
      nominator {
        firstName
        lastName
      }
    }
    talentNominationEvent {
      id
    }
  }
`);

const DownloadNominationsExcel_Mutation = graphql(/* GraphQL */ `
  mutation DownloadNominationsExcel(
    $ids: [UUID!]
    $talentNominationEventId: UUID!
  ) {
    downloadNominationsExcel(
      ids: $ids
      talentNominationEventId: $talentNominationEventId
    )
  }
`);

const columnHelper =
  createColumnHelper<TalentEventNominationsTableFragmentType>();

interface TalentEventNominationsProps {
  query: FragmentType<typeof TalentEventNominationsTable_Fragment>[];
  talentNominationEventId: string;
}

const TalentEventNominationsTable = ({
  query,
  talentNominationEventId,
}: TalentEventNominationsProps) => {
  const intl = useIntl();
  const paths = useRoutes();

  const talentEventNominations = getFragment(
    TalentEventNominationsTable_Fragment,
    query,
  );
  const { selectedRows, setSelectedRows } = useSelectedRows<string>([]);

  const [{ fetching: downloadingAllExcel }, downloadAllExcel] = useMutation(
    DownloadNominationsExcel_Mutation,
  );

  const handleDownloadError = () => {
    toast.error(intl.formatMessage(errorMessages.downloadRequestFailed));
  };

  const handleDownloadRes = (hasData: boolean) => {
    if (hasData) {
      toast.info(intl.formatMessage(commonMessages.preparingDownload));
    } else {
      handleDownloadError();
    }
  };

  const handleExcelDownload = () => {
    downloadAllExcel({
      ids: removeDuplicateIds(selectedRows),
      talentNominationEventId,
    })
      .then((res) => handleDownloadRes(!!res.data))
      .catch(handleDownloadError);
  };

  const handleExcelDownloadAll = () => {
    downloadAllExcel({
      talentNominationEventId,
    })
      .then((res) => handleDownloadRes(!!res.data))
      .catch(handleDownloadError);
  };

  const nominationIds = talentEventNominations.map((nom) => nom.id);

  const columns = [
    columnHelper.accessor(
      ({ nominee }) =>
        getFullNameLabel(nominee?.firstName, nominee?.lastName, intl),
      {
        id: "nominee",
        header: intl.formatMessage(messages.nominee),
        sortingFn: normalizedText,
        cell: ({
          getValue,
          row: {
            original: { id, talentNominationEvent },
          },
        }) =>
          nomineeNameCell(
            talentNominationEvent.id,
            id,
            getValue(),
            nominationIds,
            paths,
          ),
        meta: {
          isRowTitle: true,
        },
      },
    ),
    columnHelper.accessor(({ status }) => status?.label?.localized, {
      id: "status",
      header: intl.formatMessage(commonMessages.status),
      sortingFn: normalizedText,
      cell: ({
        row: {
          original: { status },
        },
      }) => statusCell(status),
    }),
    // received is how creation of a TalentNominationGroup is referenced
    columnHelper.accessor(({ createdAt }) => accessors.date(createdAt), {
      id: "received",
      header: intl.formatMessage(commonMessages.received),
      sortingFn: "datetime",
      cell: ({
        row: {
          original: { createdAt },
        },
      }) => cells.date(createdAt, intl),
      enableColumnFilter: false,
    }),
    columnHelper.accessor(
      ({ nominations }) =>
        getSortedNominatorNames(unpackMaybes(nominations), intl)
          .flatMap((n) => n.name)
          .join(", "),
      {
        id: "nominators",
        header: intl.formatMessage(messages.nominators),
      },
    ),
    columnHelper.accessor(
      ({ nominee }) =>
        localizedString(nominee?.department?.name?.localized, {
          intl,
          fallback: intl.formatMessage(commonMessages.notProvided),
        }),
      {
        id: "department",
        header: intl.formatMessage(commonMessages.department),
      },
    ),
    columnHelper.accessor(
      ({
        advancementNominationCount,
        lateralMovementNominationCount,
        developmentProgramsNominationCount,
      }) =>
        typesAccessor(
          advancementNominationCount ?? 0,
          lateralMovementNominationCount ?? 0,
          developmentProgramsNominationCount ?? 0,
          intl,
        ),
      {
        id: "options",
        header: intl.formatMessage({
          defaultMessage: "Options",
          id: "45ZCXX",
          description:
            "label or header for something referred to as an option, plural",
        }),
      },
    ),
  ] as ColumnDef<TalentEventNominationsTableFragmentType>[];

  return (
    <Table<TalentEventNominationsTableFragmentType>
      data={talentEventNominations}
      caption={intl.formatMessage(messages.talentNominations)}
      columns={columns}
      search={{
        internal: true,
        label: intl.formatMessage(adminMessages.searchByKeyword),
      }}
      sort={{
        internal: true,
      }}
      pagination={{
        internal: true,
        total: talentEventNominations.length,
        pageSizes: [10, 20, 50, 100, 500],
      }}
      rowSelect={{
        onRowSelection: setSelectedRows,
        getRowId: ({ id, nominee }) => `${id}-nomineeId#${nominee?.id}`,
        cell: ({ row }) =>
          rowSelectCell({
            row,
            label: getFullNameLabel(
              row.original.nominee?.firstName,
              row.original.nominee?.lastName,
              intl,
            ),
          }),
      }}
      download={{
        all: {
          enable: true,
          onClick: handleExcelDownloadAll,
          downloading: downloadingAllExcel,
        },
        spreadsheet: {
          enable: true,
          onClick: handleExcelDownload,
          downloading: downloadingAllExcel,
        },
      }}
      nullMessage={{
        title: intl.formatMessage({
          defaultMessage: "This table doesn't have any data to display.",
          id: "Rw9JVt",
          description: "Null message title for talent nominations table.",
        }),
        description: intl.formatMessage({
          defaultMessage:
            "As talent nominations for this event are received, they will automatically appear here.",
          id: "soHyUi",
          description: "Null message description for talent nominations table.",
        }),
      }}
    />
  );
};

export default TalentEventNominationsTable;
