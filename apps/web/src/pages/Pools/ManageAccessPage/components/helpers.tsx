import orderBy from "lodash/orderBy";
import type { IntlShape } from "react-intl";

import type { ManageAccessPagePoolFragment as ManageAccessPagePoolFragmentType } from "@gc-digital-talent/graphql";
import { notEmpty } from "@gc-digital-talent/helpers";
import { commonMessages } from "@gc-digital-talent/i18n";
import { Link, Chip, Chips } from "@gc-digital-talent/ui";

import RemovePoolMembershipDialog from "./RemovePoolMembershipDialog";
import type {
  ManageAccessPagePoolFragmentRoleType,
  PoolTeamMember,
} from "./types";

function orderRoles(
  roles: ManageAccessPagePoolFragmentRoleType[],
  intl: IntlShape,
) {
  return orderBy(roles, (role) => {
    const value =
      role?.displayName?.localized ??
      intl.formatMessage(commonMessages.notAvailable);

    return value
      ? value
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLocaleLowerCase()
      : value;
  });
}

export const actionCell = (
  user: PoolTeamMember,
  pool: ManageAccessPagePoolFragmentType,
  canRemoveRole: boolean,
) => (
  <div className="flex flex-wrap gap-1.5">
    <RemovePoolMembershipDialog
      user={user}
      pool={pool}
      canRemoveRole={canRemoveRole}
    />
  </div>
);

export function emailLinkCell(
  email: string | null | undefined,
  intl: IntlShape,
) {
  if (email) {
    return (
      <Link color="black" external href={`mailto:${email}`}>
        {email}
      </Link>
    );
  }

  return (
    <span className="italic">
      {intl.formatMessage({
        defaultMessage: "No email provided",
        id: "1JCjTP",
        description: "Fallback for email value",
      })}
    </span>
  );
}

export function roleCell(
  roles:
    | (ManageAccessPagePoolFragmentRoleType | null | undefined)[]
    | null
    | undefined,
  intl: IntlShape,
) {
  const nonEmptyRoles = roles?.filter(notEmpty);
  const roleChips = nonEmptyRoles
    ? orderRoles(nonEmptyRoles, intl).map((role) => (
        <Chip color="secondary" key={role?.id}>
          {role?.displayName?.localized ??
            intl.formatMessage(commonMessages.notAvailable)}
        </Chip>
      ))
    : null;

  return roleChips ? <Chips>{roleChips}</Chips> : null;
}

export function roleAccessor(
  roles:
    | (ManageAccessPagePoolFragmentRoleType | null | undefined)[]
    | null
    | undefined,
  intl: IntlShape,
) {
  const nonEmptyRoles = roles?.filter(notEmpty);

  return nonEmptyRoles
    ? orderRoles(nonEmptyRoles, intl)
        .map(
          (role) =>
            role?.displayName?.localized ??
            intl.formatMessage(commonMessages.notAvailable),
        )
        .join(", ")
    : "";
}

export const groupRoleAssignmentsByUser = (
  assignments: ManageAccessPagePoolFragmentType["roleAssignments"],
) => {
  const filteredAssignments = assignments?.filter((assignment) => {
    return (
      notEmpty(assignment.user) &&
      notEmpty(assignment.role) &&
      assignment.role.isTeamBased
    );
  });

  const users = new Map<string, PoolTeamMember>();

  filteredAssignments?.forEach((assignment) => {
    const existingMapValue = assignment?.user?.id
      ? users.get(assignment.user.id)
      : undefined;

    if (existingMapValue && assignment.role && assignment.user) {
      existingMapValue.roles = [...existingMapValue.roles, assignment.role];
      users.set(assignment.user.id, existingMapValue);
    } else if (assignment.user && assignment.role) {
      users.set(assignment.user.id, {
        ...assignment.user,
        roles: [assignment.role],
      });
    }
  });

  return Array.from(users.values());
};
