import { graphql } from "@gc-digital-talent/graphql";

export const TalentRequestUserSkillMatch_Fragment = graphql(/* GraphQL */ `
  fragment TalentRequestUserSkillMatch on Skill {
    id
    key
    name {
      localized
    }
    keywords {
      en
      fr
    }
    description {
      localized
    }
    category {
      value
      label {
        localized
      }
    }
    families {
      id
      key
      name {
        localized
      }
      description {
        localized
      }
    }
  }
`);
