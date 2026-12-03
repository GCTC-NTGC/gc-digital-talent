import { faker } from "@faker-js/faker/locale/en";
import { UniqueEnforcer } from "enforce-unique";

import type {
  SkillFamily,
  Skill,
} from "@gc-digital-talent/graphql/schema-types";

import toLocalizedString from "./fakeLocalizedString";
import staticSkillFamilies from "./skillFamilies.json" with { type: "json" };

export const getStaticSkillFamilies = (): SkillFamily[] =>
  staticSkillFamilies.data.skillFamilies.map((family) => ({
    __typename: "SkillFamily" as const,
    id: family.id,
    key: family.key,
    name: toLocalizedString(family.name),
    description: toLocalizedString(family.description),
  }));

const generateSkillFamily = (
  skills: Skill[],
  uniqueEnforcerId: UniqueEnforcer,
) => {
  const name = faker.lorem.word();
  const uniqueId = uniqueEnforcerId.enforce(() => {
    return faker.string.uuid();
  });
  const desc = faker.lorem.sentences();

  return {
    __typename: "SkillFamily" as const,
    description: toLocalizedString(desc),
    id: uniqueId,
    key: faker.helpers.slugify(name),
    name: toLocalizedString(name),
    skills: skills.length
      ? faker.helpers.arrayElements<Skill>(skills)
      : ([] as Skill[]),
  };
};

export default (numToGenerate = 15, skills: Skill[] = []) => {
  faker.seed(0); // repeatable results
  const uniqueEnforcerId = new UniqueEnforcer(); // Ensure unique IDs

  return Array.from({ length: numToGenerate }, () =>
    generateSkillFamily(skills, uniqueEnforcerId),
  );
};
