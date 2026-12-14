import type { LocalizedString } from "@gc-digital-talent/graphql";

export interface SkillExperiencesCardSkill {
  id: string;
  name?: LocalizedString | null;
  description?: LocalizedString | null;
}
