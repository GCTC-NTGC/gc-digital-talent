import type { ColumnDef } from "@tanstack/react-table";
import { createColumnHelper } from "@tanstack/react-table";
import { useIntl } from "react-intl";
import { useLocation } from "react-router";
import { useQuery } from "urql";

import type {
  DepartmentTableRowFragment,
  FragmentType,
} from "@gc-digital-talent/graphql";
import { graphql, getFragment } from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import { localizedString, commonMessages } from "@gc-digital-talent/i18n";
import { Link, Pending } from "@gc-digital-talent/ui";

import Table from "~/components/Table/ResponsiveTable/ResponsiveTable";
import { normalizedText } from "~/components/Table/sortingFns";
import useRoutes from "~/hooks/useRoutes";
import adminMessages from "~/messages/adminMessages";

import labels from "../labels";
import type { MyRoleDepartment } from "../utils";
import {
  departmentStatusAccessor,
  myRolesAccessor,
  myRolesCell,
  roleAssignmentsToRoleDepartmentArray,
  SIZE_SORT_ORDER,
  yesNoAccessor,
} from "../utils";

const columnHelper = createColumnHelper<DepartmentTableRowFragment>();

export const DepartmentTableRow_Fragment = graphql(/* GraphQL */ `
  fragment DepartmentTableRow on Department {
    id
    departmentNumber
    orgIdentifier
    isCorePublicAdministration
    isCentralAgency
    isScience
    isRegulatory
    archivedAt
    name {
      localized
    }
    size {
      value
      label {
        localized
      }
    }
  }
`);

interface DepartmentTableProps {
  departmentsQuery: FragmentType<typeof DepartmentTableRow_Fragment>[];
  title: string;
  myRolesAndTeams: MyRoleDepartment[];
}

export const DepartmentTable = ({
  departmentsQuery,
  title,
  myRolesAndTeams,
}: DepartmentTableProps) => {
  const intl = useIntl();
  const paths = useRoutes();
  const departments = getFragment(
    DepartmentTableRow_Fragment,
    departmentsQuery,
  );
  const columns = [
    columnHelper.accessor(
      (row) => localizedString(row.name?.localized, { intl }),
      {
        id: "name",
        sortingFn: normalizedText,
        header: intl.formatMessage(commonMessages.name),
        cell: ({ row: { original: department } }) => (
          <Link href={paths.departmentView(department.id)}>
            {localizedString(department.name?.localized, { intl })}
          </Link>
        ),
        meta: {
          isRowTitle: true,
        },
      },
    ),
    columnHelper.accessor("departmentNumber", {
      id: "departmentNumber",
      filterFn: "weakEquals",
      header: intl.formatMessage({
        defaultMessage: "Number",
        id: "af1unJ",
        description:
          "Title displayed for the Department table Department # column.",
      }),
    }),
    columnHelper.accessor("orgIdentifier", {
      id: "orgIdentifier",
      filterFn: "weakEquals",
      header: intl.formatMessage(adminMessages.id),
    }),
    columnHelper.accessor(
      (department) => myRolesAccessor(department.id, myRolesAndTeams, intl),
      {
        id: "myRoles",
        sortingFn: normalizedText,
        header: intl.formatMessage({
          defaultMessage: "My roles",
          id: "iEIzSc",
          description: "Label displayed for the table column header My roles",
        }),
        cell: ({ row: { original: department } }) =>
          myRolesCell(department.id, myRolesAndTeams, intl),
      },
    ),
    columnHelper.accessor(
      ({ isCorePublicAdministration }) =>
        yesNoAccessor(!!isCorePublicAdministration, intl),
      {
        id: "isCorePublicAdministration",
        header: intl.formatMessage({
          defaultMessage: "CPA",
          id: "nzn+y+",
          description:
            "Abbreviated column header for core public administration",
        }),
      },
    ),
    columnHelper.accessor(
      ({ isCentralAgency }) => yesNoAccessor(!!isCentralAgency, intl),
      {
        id: "isCentralAgency",
        header: intl.formatMessage(labels.centralAgency),
      },
    ),
    columnHelper.accessor(({ isScience }) => yesNoAccessor(!!isScience, intl), {
      id: "isScience",
      header: intl.formatMessage(labels.science),
    }),
    columnHelper.accessor(
      ({ isRegulatory }) => yesNoAccessor(!!isRegulatory, intl),
      {
        id: "isRegulatory",
        header: intl.formatMessage(labels.regulatory),
      },
    ),
    columnHelper.accessor(({ size }) => size?.value, {
      id: "size",
      header: intl.formatMessage(labels.departmentSize),
      cell: ({ row: { original: department } }) =>
        localizedString(department?.size?.label.localized, {
          intl,
          fallback: "",
        }),
      sortingFn: ({ original: a }, { original: b }) => {
        const aPosition = SIZE_SORT_ORDER.indexOf(a.size?.value ?? null);
        const bPosition = SIZE_SORT_ORDER.indexOf(b.size?.value ?? null);
        if (aPosition >= 0 && bPosition >= 0) return aPosition - bPosition;
        if (aPosition >= 0 && bPosition < 0) return -1;
        if (aPosition < 0 && bPosition >= 0) return 1;
        return 0;
      },
    }),
    columnHelper.accessor(
      ({ archivedAt }) => departmentStatusAccessor(archivedAt, intl),
      {
        id: "status",
        header: intl.formatMessage(commonMessages.status),
      },
    ),
  ] as ColumnDef<DepartmentTableRowFragment>[];

  const data = unpackMaybes(departments);

  const { pathname, search, hash } = useLocation();
  const currentUrl = `${pathname}${search}${hash}`;

  return (
    <Table<DepartmentTableRowFragment>
      data={data}
      caption={title}
      columns={columns}
      sort={{
        internal: true,
      }}
      pagination={{
        internal: true,
        total: data.length,
        pageSizes: [10, 20, 50, 100, 500],
      }}
      search={{
        internal: true,
        label: intl.formatMessage(adminMessages.searchByKeyword),
      }}
      add={{
        linkProps: {
          href: paths.departmentCreate(),
          label: intl.formatMessage({
            defaultMessage: "Create department",
            id: "WIbjog",
            description: "Heading displayed above the Create Department form.",
          }),
          from: currentUrl,
        },
      }}
      nullMessage={{
        description: intl.formatMessage({
          defaultMessage: 'Use the "Create department" button to get started.',
          id: "kiJviy",
          description: "Instructions for adding a department item.",
        }),
      }}
    />
  );
};

const Departments_Query = graphql(/* GraphQL */ `
  query Departments($whereArchived: Boolean) {
    departments(whereArchived: $whereArchived) {
      ...DepartmentTableRow
    }
    me {
      authInfo {
        id
        roleAssignments {
          ...DepartmentRoleAssignment
        }
      }
    }
  }
`);

const DepartmentTableApi = ({ title }: { title: string }) => {
  const [{ data, fetching, error }] = useQuery({
    query: Departments_Query,
    variables: {
      whereArchived: null, // explicit null value results in the Lighthouse directive not doing a thing
    },
  });

  const roleAssignments = unpackMaybes(data?.me?.authInfo?.roleAssignments);
  const myRolesAndTeams: MyRoleDepartment[] =
    roleAssignmentsToRoleDepartmentArray(roleAssignments);

  return (
    <Pending fetching={fetching} error={error}>
      <DepartmentTable
        departmentsQuery={unpackMaybes(data?.departments)}
        title={title}
        myRolesAndTeams={myRolesAndTeams}
      />
    </Pending>
  );
};

export default DepartmentTableApi;
