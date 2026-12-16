import type { ComponentPropsWithoutRef, ComponentRef } from "react";
import { useState, forwardRef } from "react";
import { useIntl } from "react-intl";
import { useOutletContext } from "react-router";
import { useMutation } from "urql";

import { ROLE_NAME } from "@gc-digital-talent/auth";
import type {
  RoleInput,
  DepartmentManageAccessPage_DepartmentFragment as DepartmentManageAccessPageDepartmentFragmentType,
} from "@gc-digital-talent/graphql";
import {
  localizedString,
  commonMessages,
  formMessages,
} from "@gc-digital-talent/i18n";
import { toast } from "@gc-digital-talent/toast";
import {
  Dialog,
  Button,
  DropdownMenu,
  Chips,
  Chip,
} from "@gc-digital-talent/ui";

import type { DepartmentMember } from "~/utils/departmentUtils";
import { getFullNameLabel } from "~/utils/nameUtils";

import { UpdateUserDepartmentRoles_Mutation } from "./operations";
import type { ContextType } from "./types";

interface RemoveDepartmentMembershipDialogProps extends ComponentPropsWithoutRef<
  typeof DropdownMenu.Item
> {
  user: DepartmentMember;
  department: DepartmentManageAccessPageDepartmentFragmentType;
  hasPlatformAdmin: boolean;
}

const RemoveDepartmentMembershipDialog = forwardRef<
  ComponentRef<typeof DropdownMenu.Item>,
  RemoveDepartmentMembershipDialogProps
>(({ user, department, hasPlatformAdmin, onSelect, ...rest }, forwardedRef) => {
  const intl = useIntl();
  const { teamId } = useOutletContext<ContextType>();
  const [{ fetching }, executeMutation] = useMutation(
    UpdateUserDepartmentRoles_Mutation,
  );
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const roleInputArray: RoleInput[] = user.roles.map((role) => {
    return { roleId: role.id, teamId };
  });
  if (
    !hasPlatformAdmin &&
    user.roles.find((role) => role.name === ROLE_NAME.DepartmentAdmin)
  ) {
    return null;
  }

  const handleError = () => {
    toast.error(
      intl.formatMessage({
        defaultMessage: "Member removal failed",
        id: "fsvf1L",
        description:
          "Alert displayed to user when an error occurs while removing a community member",
      }),
    );
  };

  const handleRemove = () => {
    executeMutation({
      updateUserRolesInput: {
        userId: user.id,
        roleAssignmentsInput: {
          detach: roleInputArray,
        },
      },
    })
      .then((res) => {
        if (!res.data?.updateUserRoles?.id || res.error) {
          throw new Error();
        }

        setIsOpen(false);
        toast.success(
          intl.formatMessage({
            defaultMessage: "Member removed successfully",
            id: "KWXIKL",
            description:
              "Alert displayed to user when a community member is removed",
          }),
        );
      })
      .catch(handleError);
  };

  const userName = getFullNameLabel(user.firstName, user.lastName, intl);
  const departmentName = localizedString(department.name?.localized, {
    intl,
    fallback: intl.formatMessage(commonMessages.notFound),
  });
  const label = intl.formatMessage({
    defaultMessage: "Remove member",
    id: "wsKhRd",
    description: "Label for the dialog to remove a users community membership",
  });

  return (
    <Dialog.Root open={isOpen} onOpenChange={setIsOpen}>
      <Dialog.Trigger>
        <DropdownMenu.Item
          ref={forwardedRef}
          onSelect={(event) => {
            event.preventDefault();
            onSelect?.(event);
          }}
          {...rest}
        >
          {intl.formatMessage({
            defaultMessage: "Remove member",
            id: "wsKhRd",
            description:
              "Label for the dialog to remove a users community membership",
          })}
        </DropdownMenu.Item>
      </Dialog.Trigger>
      <Dialog.Content>
        <Dialog.Header
          subtitle={intl.formatMessage(
            {
              defaultMessage: "Remove {userName} from {departmentName}.",
              id: "NBf3bX",
              description:
                "Label for the dialog trigger to remove a user from a department",
            },
            {
              userName,
              departmentName,
            },
          )}
        >
          {label}
        </Dialog.Header>
        <Dialog.Body>
          {user.roles.length ? (
            <>
              <p className="mb-6">
                {intl.formatMessage({
                  defaultMessage:
                    "They will lose all of the following department roles",
                  id: "3DBCsk",
                  description:
                    "Lead text for the list of roles the user will lose",
                })}
                {intl.formatMessage(commonMessages.dividingColon)}
              </p>
              <Chips>
                {user.roles.map((role) => (
                  <Chip key={role.id} color="secondary">
                    {localizedString(role.displayName?.localized, { intl })}
                  </Chip>
                ))}
              </Chips>
            </>
          ) : null}
          <Dialog.Footer>
            <Button color="error" onClick={handleRemove} disabled={fetching}>
              {fetching ? intl.formatMessage(commonMessages.saving) : label}
            </Button>
            <Dialog.Close>
              <Button color="warning" mode="inline">
                {intl.formatMessage(formMessages.cancelGoBack)}
              </Button>
            </Dialog.Close>
          </Dialog.Footer>
        </Dialog.Body>
      </Dialog.Content>
    </Dialog.Root>
  );
});

export default RemoveDepartmentMembershipDialog;
