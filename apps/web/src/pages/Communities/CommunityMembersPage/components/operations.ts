import { graphql } from "@gc-digital-talent/graphql";

export const UpdateUserCommunityRoles_Mutation = graphql(/* GraphQL */ `
  mutation UpdateCommunityUserRoles(
    $updateUserRolesInput: UpdateUserRolesInput!
  ) {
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

export const CommunityMembersPage_CommunityFragment = graphql(/* GraphQL */ `
  fragment CommunityMembersPage_Community on Community {
    id
    key
    name {
      localized
    }
    description {
      localized
    }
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
        workEmail
        firstName
        lastName
      }
    }
  }
`);
