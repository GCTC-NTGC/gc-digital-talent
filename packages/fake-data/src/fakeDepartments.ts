import { faker } from "@faker-js/faker/locale/en";

import { DepartmentSize } from "@gc-digital-talent/graphql/schema-types";

import staticDepartments from "./departments.json" with { type: "json" };
import toLocalizedEnum from "./fakeLocalizedEnum";
import toLocalizedString from "./fakeLocalizedString";

const toDepartmentSize = (value: string) =>
  Object.values(DepartmentSize).find((size) => String(size) === value) ??
  DepartmentSize.Micro;

export default (preventFakerReset = false) => {
  if (!preventFakerReset) {
    faker.seed(0); // repeatable results
  }
  return staticDepartments.data.departments.map((department) => ({
    ...department,
    __typename: "Department" as const,
    id: faker.string.uuid(),
    name: toLocalizedString(department.name),
    areaOfSelection: toLocalizedString(faker.lorem.paragraph()),
    archivedAt: null,
    size: department.size
      ? toLocalizedEnum(
          toDepartmentSize(department.size.value),
          "LocalizedDepartmentSize",
        )
      : null,
  }));
};
