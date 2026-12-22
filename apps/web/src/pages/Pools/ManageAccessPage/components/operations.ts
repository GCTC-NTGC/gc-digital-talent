import { graphql } from "@gc-digital-talent/graphql";

export const UpdateUserProcessRoles_Mutation = graphql(/* GraphQL */ `
  mutation UpdateUserProcessRole($updateUserRolesInput: UpdateUserRolesInput!) {
    updateUserRoles(updateUserRolesInput: $updateUserRolesInput) {
      id
      roleAssignments {
        id
        role {
          id
          name
          isTeamBased
          displayName {
            localized
          }
        }
      }
    }
  }
`);

export const ManageAccessPage_PoolFragment = graphql(/* GraphQL */ `
  fragment ManageAccessPagePool on Pool {
    id
    name {
      localized
    }
    teamIdForRoleAssignment
    roleAssignments {
      id
      role {
        id
        name
        isTeamBased
        displayName {
          localized
        }
      }
      user {
        id
        firstName
        lastName
        workEmail
      }
    }
  }
`);
