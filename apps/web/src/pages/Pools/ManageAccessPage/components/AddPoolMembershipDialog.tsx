import PlusCircleIcon from "@heroicons/react/20/solid/PlusCircleIcon";
import debounce from "lodash/debounce";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { useIntl } from "react-intl";
import { useMutation } from "urql";

import { Combobox } from "@gc-digital-talent/forms";
import type {
  RoleInput,
  ManageAccessPagePoolFragment as ManageAccessPagePoolFragmentType,
} from "@gc-digital-talent/graphql";
import {
  commonMessages,
  errorMessages,
  formMessages,
} from "@gc-digital-talent/i18n";
import { toast } from "@gc-digital-talent/toast";
import { Dialog, Button } from "@gc-digital-talent/ui";

import RolesAndPermissionsPageMessage from "~/components/RolesAndPermissionsPageMessage/RolesAndPermissionsPageMessage";

import { UpdateUserProcessRoles_Mutation } from "./operations";
import type { ManageAccessFormValues, PoolTeamMember } from "./types";
import useAvailableRoles from "./useAvailableRoles";
import useAvailableUsers from "./useAvailableUsers";

interface AddPoolMembershipDialogProps {
  pool: ManageAccessPagePoolFragmentType;
  members: PoolTeamMember[];
}

const AddPoolMembershipDialog = ({ pool }: AddPoolMembershipDialogProps) => {
  const intl = useIntl();
  const [query, setQuery] = useState<string>("");
  const { users, fetching: usersFetching } = useAvailableUsers(query);

  const teamId = pool?.teamIdForRoleAssignment;
  const { roles, fetching: rolesFetching } = useAvailableRoles();
  const [, executeMutation] = useMutation(UpdateUserProcessRoles_Mutation);
  const [isOpen, setIsOpen] = useState<boolean>(false);

  const methods = useForm<ManageAccessFormValues>({
    defaultValues: {
      userId: "",
      teamId: teamId ?? undefined,
      roles: [],
    },
  });

  const {
    handleSubmit,
    formState: { isSubmitting },
  } = methods;

  const handleSave = async (formValues: ManageAccessFormValues) => {
    const roleInputArray: RoleInput[] = formValues.roles.map((role) => {
      return { roleId: role, teamId };
    });

    await executeMutation({
      updateUserRolesInput: {
        userId: formValues.userId,
        roleAssignmentsInput: {
          attach: roleInputArray,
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
            defaultMessage: "Member added successfully",
            id: "KESOSJ",
            description:
              "Alert displayed to user when a community member was added to a community",
          }),
        );
      })
      .catch(() => {
        toast.error(
          intl.formatMessage({
            defaultMessage: "Member addition failed",
            id: "BbI16K",
            description:
              "Alert displayed to user when a community member was not added to a community",
          }),
        );
      });
  };

  const handleDebouncedSearch = debounce((newQuery: string) => {
    setQuery(newQuery);
  }, 300);

  const roleOptions = roles.map((role) => ({
    label:
      role.displayName?.localized ??
      intl.formatMessage(commonMessages.notAvailable),
    value: role.id,
  }));

  const userOptions = users?.map((user) => ({
    value: user.id,
    label: user.workEmail ?? user.id,
  }));

  return (
    <Dialog.Root open={isOpen} onOpenChange={setIsOpen}>
      <Dialog.Trigger>
        <Button color="primary" icon={PlusCircleIcon}>
          {intl.formatMessage({
            defaultMessage: "Add member",
            id: "MkUz+j",
            description: "Label for the add member to community form (action)",
          })}
        </Button>
      </Dialog.Trigger>
      <Dialog.Content>
        <Dialog.Header
          subtitle={intl.formatMessage(
            {
              defaultMessage:
                "Select the user you would like to add to {teamName} along with their roles.",
              id: "fuGqZQ",
              description: "Subtitle for the add member to team form",
            },
            {
              teamName:
                pool.name?.localized ??
                intl.formatMessage(commonMessages.notAvailable),
            },
          )}
        >
          {intl.formatMessage({
            defaultMessage: "Add member",
            id: "IHyNL8",
            description: "Title for the add member to community form",
          })}
        </Dialog.Header>
        <Dialog.Body>
          <RolesAndPermissionsPageMessage />
          <FormProvider {...methods}>
            <form onSubmit={handleSubmit(handleSave)}>
              <div className="flex flex-col gap-y-6">
                <p>
                  {intl.formatMessage({
                    defaultMessage:
                      "Only users with verified employee emails can be added to this process.",
                    id: "+E05kW",
                    description:
                      "Warning that only verified work emails can be selected",
                  })}
                </p>
                <Combobox
                  id="userId"
                  name="userId"
                  fetching={usersFetching}
                  isExternalSearch
                  onSearch={handleDebouncedSearch}
                  total={users.length}
                  rules={{
                    required: intl.formatMessage(errorMessages.required),
                  }}
                  label={intl.formatMessage({
                    defaultMessage: "Verified employee email",
                    id: "dRH0kc",
                    description: "A label for a verified work email",
                  })}
                  options={userOptions ?? []}
                />
                <input type="hidden" name="poolId" value={pool.id} />
                <Combobox
                  id="roles"
                  name="roles"
                  isMulti
                  fetching={rolesFetching}
                  label={intl.formatMessage({
                    defaultMessage: "Roles",
                    id: "RIcumI",
                    description:
                      "Label for the input to add roles to a user's community membership",
                  })}
                  rules={{
                    required: intl.formatMessage(errorMessages.required),
                  }}
                  placeholder={intl.formatMessage({
                    defaultMessage: "Select roles",
                    id: "Cn73yN",
                    description: "Placeholder text for role selection input",
                  })}
                  options={roleOptions}
                />
              </div>
              <Dialog.Footer>
                <Button color="primary" type="submit" disabled={isSubmitting}>
                  {isSubmitting
                    ? intl.formatMessage(commonMessages.saving)
                    : intl.formatMessage({
                        defaultMessage: "Save and add member",
                        id: "mKrj0x",
                        description: "Label for add member to a community form",
                      })}
                </Button>
                <Dialog.Close>
                  <Button color="warning" mode="inline">
                    {intl.formatMessage(formMessages.cancelGoBack)}
                  </Button>
                </Dialog.Close>
              </Dialog.Footer>
            </form>
          </FormProvider>
        </Dialog.Body>
      </Dialog.Content>
    </Dialog.Root>
  );
};

export default AddPoolMembershipDialog;
