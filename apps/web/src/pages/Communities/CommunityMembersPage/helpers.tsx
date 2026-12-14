import EllipsisVerticalIcon from "@heroicons/react/16/solid/EllipsisVerticalIcon";
import orderBy from "lodash/orderBy";
import type { IntlShape } from "react-intl";

import type { AuthRole } from "@gc-digital-talent/auth";
import type { CommunityMembersPage_CommunityFragment as CommunityMembersPageCommunityFragmentType } from "@gc-digital-talent/graphql";
import { notEmpty, unpackMaybes } from "@gc-digital-talent/helpers";
import { commonMessages } from "@gc-digital-talent/i18n";
import { DropdownMenu, IconButton, Link, Ul } from "@gc-digital-talent/ui";

import type { CommunityMember } from "~/utils/communityUtils";

import EditCommunityMemberDialog from "./components/EditCommunityMemberDialog";
import RemoveCommunityMemberDialog from "./components/RemoveCommunityMemberDialog";

export function orderRoles(roles: AuthRole[], intl: IntlShape) {
  return orderBy(roles, ({ displayName }) => {
    const value =
      displayName?.localized ?? intl.formatMessage(commonMessages.notAvailable);

    return value
      ? value
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLocaleLowerCase()
      : value;
  });
}

export const actionCell = (
  user: CommunityMember,
  community: CommunityMembersPageCommunityFragmentType,
  hasPlatformAdmin: boolean,
  intl: IntlShape,
) => {
  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger
          render={
            <IconButton
              icon={EllipsisVerticalIcon}
              color="black"
              label={intl.formatMessage(
                {
                  defaultMessage: "Actions for {userName} in {communityName}",
                  id: "J+haAz",
                  description:
                    "Aria label for the menu trigger for community actions",
                },
                {
                  userName: `${user.firstName} ${user.lastName}`,
                  communityName:
                    community.name?.localized ??
                    intl.formatMessage(commonMessages.notAvailable),
                },
              )}
            />
          }
        />
        <DropdownMenu.Popup portalProps={{ keepMounted: true }}>
          <EditCommunityMemberDialog
            user={user}
            community={community}
            hasPlatformAdmin={hasPlatformAdmin}
          />
          <RemoveCommunityMemberDialog
            user={user}
            community={community}
            hasPlatformAdmin={hasPlatformAdmin}
          />
        </DropdownMenu.Popup>
      </DropdownMenu.Root>
    </>
  );
};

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
  roles: (AuthRole | null | undefined)[] | null | undefined,
  intl: IntlShape,
) {
  const nonEmptyRoles = unpackMaybes(roles);
  const roleItems = nonEmptyRoles
    ? orderRoles(nonEmptyRoles, intl).map((role) => (
        <li key={role.id}>
          {role.displayName?.localized ??
            intl.formatMessage(commonMessages.notAvailable)}
        </li>
      ))
    : null;

  return roleItems ? <Ul>{roleItems}</Ul> : null;
}

export function roleAccessor(
  roles: (AuthRole | null | undefined)[] | null | undefined,
  intl: IntlShape,
) {
  const nonEmptyRoles = roles?.filter(notEmpty);

  return nonEmptyRoles
    ? orderRoles(nonEmptyRoles, intl)
        .map(
          (role) =>
            role.displayName?.localized ??
            intl.formatMessage(commonMessages.notAvailable),
        )
        .join(", ")
    : "";
}
