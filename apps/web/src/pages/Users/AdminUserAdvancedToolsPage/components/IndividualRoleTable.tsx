import type { ColumnDef } from "@tanstack/react-table";
import { createColumnHelper } from "@tanstack/react-table";
import { useIntl } from "react-intl";

import type { AuthRoleAssignment } from "@gc-digital-talent/auth";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import { localizedString } from "@gc-digital-talent/i18n";
import { Heading } from "@gc-digital-talent/ui";

import Table from "~/components/Table/ResponsiveTable/ResponsiveTable";
import { normalizedText } from "~/components/Table/sortingFns";
import tableMessages from "~/components/Table/tableMessages";

import type { RoleTableProps } from "../utils";
import { getRoleTableFragments, roleCell } from "../utils";
import AddIndividualRoleDialog from "./AddIndividualRoleDialog";
import RemoveIndividualRoleDialog from "./RemoveIndividualRoleDialog";

const columnHelper = createColumnHelper<AuthRoleAssignment>();

const IndividualRoleTable = ({ query, optionsQuery }: RoleTableProps) => {
  const intl = useIntl();
  const { user } = getRoleTableFragments({ query, optionsQuery });

  const columns = [
    columnHelper.display({
      id: "actions",
      enableHiding: false,
      header: intl.formatMessage(tableMessages.actions),
      cell: ({
        row: {
          original: { role },
        },
      }) =>
        role ? <RemoveIndividualRoleDialog query={query} role={role} /> : null,
    }),
    columnHelper.accessor(
      ({ role }) =>
        localizedString(role?.displayName?.localized, { intl, fallback: "" }),
      {
        id: "role",
        enableHiding: false,
        sortingFn: normalizedText,
        header: intl.formatMessage({
          defaultMessage: "Role",
          id: "uBmoxQ",
          description: "Title displayed for the role table display name column",
        }),
        cell: ({ getValue }) => roleCell(getValue()),
      },
    ),
  ] as ColumnDef<AuthRoleAssignment>[];

  const data = unpackMaybes(user.authInfo?.roleAssignments).filter(
    (assignment) => !assignment.role?.isTeamBased,
  );

  const pageTitle = intl.formatMessage({
    defaultMessage: "Individual roles",
    id: "Yg2TIH",
    description: "Heading for updating a users individual roles",
  });

  return (
    <>
      <Heading rank="h3" size="h4" className="font-bold">
        {pageTitle}
      </Heading>
      <Table<AuthRoleAssignment>
        caption={pageTitle}
        data={data}
        columns={columns}
        urlSync={false}
        search={{
          internal: true,
          label: intl.formatMessage({
            defaultMessage: "Search roles",
            id: "paTLlJ",
            description: "Label for the roles table search input",
          }),
        }}
        sort={{
          internal: true,
        }}
        add={{
          component: <AddIndividualRoleDialog {...{ query, optionsQuery }} />,
        }}
        nullMessage={{
          description: intl.formatMessage({
            defaultMessage:
              'Use the "Add individual role" button to get started.',
            id: "1xI8uo",
            description: "Instructions for adding a role to a user.",
          }),
        }}
      />
    </>
  );
};

export default IndividualRoleTable;
