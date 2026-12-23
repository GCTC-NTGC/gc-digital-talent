import { FAR_PAST_DATE, PAST_DATE } from "@gc-digital-talent/date-helpers";
import type {
  PoolCandidate,
  Skill,
} from "@gc-digital-talent/graphql/schema-types";
import {
  ArmedForcesStatus,
  CitizenshipStatus,
  FlexibleWorkLocation,
  PositionDuration,
  ProvinceOrTerritory,
  SkillCategory,
  WorkRegion,
} from "@gc-digital-talent/graphql/schema-types";

import { test, expect } from "~/fixtures";
import { createAndSubmitApplication } from "~/utils/applications";
import { loginBySub } from "~/utils/auth";
import type { GraphQLContext } from "~/utils/graphql";
import graphql from "~/utils/graphql";
import { generateUniqueTestId } from "~/utils/id";
import { createAndPublishPool } from "~/utils/pools";
import { getSkills } from "~/utils/skills";
import { createUserWithRoles, deleteUser, me } from "~/utils/user";

const LOCALIZED_STRING = {
  en: "test snapshot EN",
  fr: "test snapshot FR",
};

test.describe("Snapshot", () => {
  let uniqueTestId: string;
  let sub: string;
  let candidate: PoolCandidate;
  let technicalSkill: Skill | undefined;
  let adminCtx: GraphQLContext;
  let userId: string | undefined;

  test.beforeAll(async () => {
    uniqueTestId = generateUniqueTestId();
    sub = `playwright.sub.${uniqueTestId}`;
    adminCtx = await graphql.newContext();

    technicalSkill = await getSkills(adminCtx, {}).then((skills) => {
      return skills.find(
        (skill) => skill.category.value === SkillCategory.Technical,
      );
    });

    const createdUser = await createUserWithRoles(adminCtx, {
      roles: ["base_user"],
      user: {
        email: `${sub}@example.org`,
        emailVerifiedAt: PAST_DATE,
        sub,
        currentProvince: ProvinceOrTerritory.Alberta,
        currentCity: "Test city",
        telephone: "+10123456789",
        armedForcesStatus: ArmedForcesStatus.Veteran,
        citizenship: CitizenshipStatus.Citizen,
        lookingForEnglish: true,
        isGovEmployee: false,
        hasPriorityEntitlement: true,
        priorityNumber: "123",
        locationPreferences: [WorkRegion.Atlantic],
        flexibleWorkLocations: [
          FlexibleWorkLocation.Remote,
          FlexibleWorkLocation.Hybrid,
          FlexibleWorkLocation.Onsite,
        ],
        positionDuration: [PositionDuration.Permanent],
        personalExperiences: {
          create: [
            {
              organization: "Test Organization or platform",
              learningDescription: "Test Experience Learning Description",
              skills: {
                sync: [
                  {
                    details: `Test Skill ${technicalSkill?.name.en}`,
                    id: technicalSkill?.id ?? "",
                  },
                ],
              },
              startDate: FAR_PAST_DATE,
              title: "Test Experience",
            },
          ],
        },
      },
    });
    userId = createdUser?.id;

    const admin = await me(adminCtx, {});
    const createdPool = await createAndPublishPool(adminCtx, {
      userId: admin?.id ?? "",
      skillIds: technicalSkill ? [technicalSkill?.id] : undefined,
      name: LOCALIZED_STRING,
    });

    const applicantCtx = await graphql.newContext(
      createdUser?.authInfo?.sub ?? "applicant@test.com",
    );
    const applicant = await me(applicantCtx, {});

    const application = await createAndSubmitApplication(applicantCtx, {
      poolId: createdPool.id,
      personalExperienceId: applicant?.experiences?.[0]?.id ?? "",
      signature: `${applicant.firstName} signature`,
    });

    candidate = application;
  });

  test.afterAll(async () => {
    if (userId) {
      await deleteUser(adminCtx, { id: userId });
    }
  });

  test("Renders content", async ({ appPage }) => {
    await loginBySub(appPage.page, "admin@test.com");
    await appPage.page.goto(`/en/admin/candidates/${candidate.id}/application`);
    await appPage.waitForGraphqlResponse("PoolCandidateSnapshot");

    // check verification appears
    await expect(
      appPage.page
        .locator("div")
        .filter({
          hasText: /^Priority entitlementsThis claim is unverified\.$/,
        })
        .getByRole("paragraph"),
    ).toBeVisible();
    await expect(
      appPage.page
        .locator("div")
        .filter({ hasText: /^Veteran statusThis claim is unverified\.$/ })
        .getByRole("paragraph"),
    ).toBeVisible();

    // expand snapshot
    await appPage.page
      .getByRole("button", { name: "Expand all application" })
      .click();

    // personal information
    const personal = appPage.page.getByRole("region", {
      name: /personal and contact/i,
    });
    await expect(personal).toContainText(/given namePlaywright/i);
    await expect(personal).toContainText(/playwright.sub./);

    // education experience
    const educationExperience = appPage.page.getByRole("region", {
      name: /minimum experience or equivalent/i,
    });
    await expect(
      educationExperience.getByText(/Applied work experience/i),
    ).toBeVisible();
    await expect(
      educationExperience.getByText(/Test Experience/i),
    ).toBeVisible();

    // essential skills
    const essentialSkills = appPage.page.getByRole("region", {
      name: /essential skills/i,
    });
    await expect(
      essentialSkills.getByRole("heading", {
        name: technicalSkill?.name.en ?? "",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      essentialSkills.getByText(`Test skill ${technicalSkill?.name?.en}`),
    ).toBeVisible();

    // work preferences
    const workPreferences = appPage.page.getByRole("region", {
      name: /work preferences/i,
    });
    await expect(
      workPreferences.getByText(/Indeterminate \(permanent only\)/i),
    ).toBeVisible();
    await expect(workPreferences.getByText(/Test city/i)).toBeVisible();

    // Citizenship, veteran status and priority entitlements
    const govEmployee = appPage.page.getByRole("region", {
      name: /citizenship, veteran status and priority entitlements/i,
    });
    await expect(
      govEmployee.getByText(/Yes, I have a priority/i),
    ).toBeVisible();
    await expect(
      govEmployee.getByText(
        "Priority number provided by the Public Service Commission of Canada123",
      ),
    ).toBeVisible();

    // signature
    const signature = appPage.page.getByRole("region", {
      name: /signature/i,
    });
    await expect(signature.getByText(/Playwright signature/i)).toBeVisible();

    // assert experience appears three times, twice in snapshot and once in career timeline
    await expect(
      appPage.page.getByRole("heading").getByText(/Test experience/i),
    ).toHaveCount(3);
  });
});
