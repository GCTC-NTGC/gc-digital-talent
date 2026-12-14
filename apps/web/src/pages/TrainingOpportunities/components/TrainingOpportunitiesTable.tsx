import type {
  ColumnDef,
  PaginationState,
  SortingState,
} from "@tanstack/react-table";
import { createColumnHelper } from "@tanstack/react-table";
import { useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { useLocation } from "react-router";
import { useQuery } from "urql";

import type {
  CourseLanguage,
  DeadlineStatus,
  LocalizedString,
  QueryTrainingOpportunitiesPaginatedOrderByOrderByClause,
} from "@gc-digital-talent/graphql";
import {
  graphql,
  SortOrder,
  TrainingOpportunitiesOrderByColumn,
} from "@gc-digital-talent/graphql";
import { notEmpty } from "@gc-digital-talent/helpers";
import type { GenericLocalizedEnum, Locales } from "@gc-digital-talent/i18n";
import { commonMessages, getLocale } from "@gc-digital-talent/i18n";
import type { ChipProps } from "@gc-digital-talent/ui";
import { Chip, Link } from "@gc-digital-talent/ui";

import accessors from "~/components/Table/accessors";
import Table, {
  getTableStateFromSearchParams,
} from "~/components/Table/ResponsiveTable/ResponsiveTable";
import type { InitialState } from "~/components/Table/ResponsiveTable/types";
import useRoutes from "~/hooks/useRoutes";
import adminMessages from "~/messages/adminMessages";

import formLabels from "../formLabels";

interface TrainingOpportunityRow {
  id: string;
  title?: LocalizedString | null;
  courseLanguage?: GenericLocalizedEnum<CourseLanguage> | null;
  registrationDeadline?: string | null;
  registrationDeadlineStatus?: GenericLocalizedEnum<DeadlineStatus> | null;
  trainingStart?: string | null;
  trainingEnd?: string | null;
  pinned?: boolean | null;
}

const columnHelper = createColumnHelper<TrainingOpportunityRow>();

const INITIAL_STATE: InitialState = {
  hiddenColumnIds: [],
  paginationState: {
    pageIndex: 0,
    pageSize: 10,
  },
  sortState: [],
  searchState: {},
};

const defaultState = {
  ...INITIAL_STATE,
  sortState: [{ id: "name", desc: false }],
  filters: {},
};

function transformSortStateToOrderByClause(
  locale: Locales,
  sortingRule?: SortingState,
):
  | QueryTrainingOpportunitiesPaginatedOrderByOrderByClause
  | QueryTrainingOpportunitiesPaginatedOrderByOrderByClause[]
  | undefined {
  const columnMap = new Map<string, TrainingOpportunitiesOrderByColumn>([
    [
      "name",
      locale === "fr"
        ? TrainingOpportunitiesOrderByColumn.TitleFr
        : TrainingOpportunitiesOrderByColumn.TitleEn,
    ],
    ["language", TrainingOpportunitiesOrderByColumn.CourseLanguage],
    ["status", TrainingOpportunitiesOrderByColumn.RegistrationDeadline], // deadline status is not a real column, but sorting by deadline achieves the same thing
    [
      "applicationDeadline",
      TrainingOpportunitiesOrderByColumn.RegistrationDeadline,
    ],
    ["trainingStartDate", TrainingOpportunitiesOrderByColumn.TrainingStart],
    ["trainingEndDate", TrainingOpportunitiesOrderByColumn.TrainingEnd],
  ]);

  const orderBy = sortingRule
    ?.map((rule) => {
      const columnName = columnMap.get(rule.id);
      if (!columnName) return undefined;
      return {
        column: columnName,
        order: rule.desc ? SortOrder.Desc : SortOrder.Asc,
      };
    })
    .filter(notEmpty);

  return orderBy?.length ? orderBy : undefined;
}

const TrainingOpportunitiesPaginated_Query = graphql(/* GraphQL */ `
  query TrainingOpportunitiesPaginated(
    $first: Int
    $page: Int
    $orderBy: [QueryTrainingOpportunitiesPaginatedOrderByOrderByClause!]
  ) {
    trainingOpportunitiesPaginated(
      first: $first
      page: $page
      orderBy: $orderBy
    ) {
      data {
        id
        title {
          localized
        }
        courseLanguage {
          value
          label {
            localized
          }
        }
        registrationDeadline
        registrationDeadlineStatus {
          value
          label {
            localized
          }
        }
        trainingStart
        trainingEnd
        pinned
      }
      paginatorInfo {
        count
        currentPage
        firstItem
        hasMorePages
        lastItem
        lastPage
        perPage
        total
      }
    }
  }
`);

interface TrainingOpportunitiesTableProps {
  title: string;
}

const TrainingOpportunitiesTable = ({
  title,
}: TrainingOpportunitiesTableProps) => {
  const intl = useIntl();
  const locale = getLocale(intl);
  const paths = useRoutes();
  const initialState = getTableStateFromSearchParams(defaultState);

  const { pathname, search, hash } = useLocation();
  const currentUrl = `${pathname}${search}${hash}`;

  const [paginationState, setPaginationState] = useState<PaginationState>(
    initialState.paginationState
      ? {
          ...initialState.paginationState,
          pageIndex: initialState.paginationState.pageIndex + 1,
        }
      : INITIAL_STATE.paginationState,
  );
  const [sortState, setSortState] = useState<SortingState | undefined>(
    initialState.sortState ?? [{ id: "title", desc: false }],
  );

  const handlePaginationStateChange = ({
    pageIndex,
    pageSize,
  }: PaginationState) => {
    setPaginationState((previous) => ({
      pageIndex:
        previous.pageSize === pageSize
          ? (pageIndex ?? INITIAL_STATE.paginationState.pageIndex)
          : 0,
      pageSize: pageSize ?? INITIAL_STATE.paginationState.pageSize,
    }));
  };

  const statusChipStyles: Record<DeadlineStatus, ChipProps["color"]> = {
    PUBLISHED: "primary",
    EXPIRED: "gray",
  } as const;

  const columns = [
    columnHelper.accessor(
      (opportunity) =>
        opportunity.title?.localized ??
        intl.formatMessage(commonMessages.notAvailable),
      {
        id: "name",
        header: intl.formatMessage(commonMessages.name),
        cell: ({ row: { original: opportunity } }) =>
          opportunity.id ? (
            <Link
              href={paths.trainingOpportunityView(opportunity.id)}
              className="font-bold"
            >
              {opportunity.title?.localized ??
                intl.formatMessage(commonMessages.notAvailable)}
            </Link>
          ) : (
            (opportunity.title?.localized ??
            intl.formatMessage(commonMessages.notAvailable))
          ),
        meta: {
          isRowTitle: true,
        },
      },
    ),
    columnHelper.accessor(
      (opportunity) =>
        opportunity.courseLanguage?.label?.localized ??
        intl.formatMessage(commonMessages.notAvailable),
      {
        id: "language",
        header: intl.formatMessage({
          defaultMessage: "Language",
          id: "k3i6lU",
          description: "Legend for a language input or title",
        }),
        cell: ({ row: { original: opportunity } }) =>
          opportunity.courseLanguage?.label?.localized ??
          intl.formatMessage(commonMessages.notAvailable),
      },
    ),
    columnHelper.accessor(
      (opportunity) => opportunity.registrationDeadlineStatus,
      {
        id: "status",
        header: intl.formatMessage(commonMessages.status),
        cell: ({ row: { original: opportunity } }) =>
          opportunity.registrationDeadlineStatus?.value ? (
            <Chip
              color={
                statusChipStyles[opportunity.registrationDeadlineStatus.value]
              }
            >
              {opportunity.registrationDeadlineStatus?.label?.localized ??
                intl.formatMessage(commonMessages.notAvailable)}
            </Chip>
          ) : (
            intl.formatMessage(adminMessages.noneProvided)
          ),
      },
    ),
    columnHelper.accessor(
      (opportunity) => accessors.date(opportunity.registrationDeadline),
      {
        id: "applicationDeadline",
        header: intl.formatMessage(formLabels.applicationDeadline),
        cell: ({ row: { original: opportunity } }) =>
          opportunity.registrationDeadline,
      },
    ),
    columnHelper.accessor(
      (opportunity) => accessors.date(opportunity.trainingStart),
      {
        id: "trainingStartDate",
        header: intl.formatMessage(formLabels.trainingStartDate),
        cell: ({ row: { original: opportunity } }) => opportunity.trainingStart,
      },
    ),
    columnHelper.accessor(
      (opportunity) => accessors.date(opportunity.trainingEnd),
      {
        id: "trainingEndDate",
        header: intl.formatMessage(formLabels.trainingEndDate),
        cell: ({ row: { original: opportunity } }) =>
          opportunity.trainingEnd ??
          intl.formatMessage(adminMessages.noneProvided),
      },
    ),
  ] as ColumnDef<TrainingOpportunityRow>[];

  const [{ data, fetching }] = useQuery({
    query: TrainingOpportunitiesPaginated_Query,
    variables: {
      page: paginationState.pageIndex,
      first: paginationState.pageSize,
      orderBy: sortState
        ? transformSortStateToOrderByClause(locale, sortState)
        : undefined,
    },
  });

  const filteredData: TrainingOpportunityRow[] = useMemo(() => {
    const opportunities = data?.trainingOpportunitiesPaginated?.data ?? [];
    return opportunities.filter(notEmpty);
  }, [data?.trainingOpportunitiesPaginated?.data]);

  return (
    <Table<TrainingOpportunityRow>
      data={filteredData}
      caption={title}
      columns={columns}
      isLoading={fetching}
      pagination={{
        internal: false,
        initialState: INITIAL_STATE.paginationState,
        state: paginationState,
        total: data?.trainingOpportunitiesPaginated?.paginatorInfo.total,
        pageSizes: [10, 20, 50, 100, 500],
        onPaginationChange: ({ pageIndex, pageSize }: PaginationState) => {
          handlePaginationStateChange({ pageIndex, pageSize });
        },
      }}
      sort={{
        internal: false,
        onSortChange: setSortState,
        initialState: defaultState.sortState,
      }}
      add={{
        linkProps: {
          href: paths.trainingOpportunityCreate(),
          label: intl.formatMessage({
            defaultMessage: "Create training opportunity",
            id: "PdkgWB",
            description:
              "Title for link to page to create a training opportunity (imperative in French)",
          }),
          from: currentUrl,
        },
      }}
    />
  );
};

export default TrainingOpportunitiesTable;
