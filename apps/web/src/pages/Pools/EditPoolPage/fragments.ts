import { graphql } from "@gc-digital-talent/graphql";

export const EditPoolSkills_Fragment = graphql(/* GraphQL */ `
  fragment EditPoolSkills on Pool {
    id
    status {
      value
      label {
        localized
      }
    }
    poolSkills {
      id
      type {
        value
        label {
          localized
        }
      }
      requiredLevel
      ...SkillTablePoolSkill
    }
  }
`);
