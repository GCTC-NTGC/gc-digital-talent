import { nowUTCDateTime } from "@gc-digital-talent/date-helpers";
import type {
  CommunityInterest,
  DevelopmentProgram,
  EducationExperience,
  User,
} from "@gc-digital-talent/graphql/schema-types";
import { DevelopmentProgramParticipationStatus } from "@gc-digital-talent/graphql/schema-types";

import { test, expect } from "~/fixtures";
import CommunityInterestPage from "~/fixtures/CommunityInterest";
import {
  createCommunity,
  createCommunityInterest,
  deleteCommunityInterest,
  createCommunityDevelopmentProgram,
  createDevelopmentProgram,
  assignCommunityAdminRole,
} from "~/utils/communities";
import { createEducationExperience } from "~/utils/experiences";
import type { GraphQLContext } from "~/utils/graphql";
import graphql from "~/utils/graphql";
import { generateUniqueTestId } from "~/utils/id";
import { createUserWithRoles, deleteUser } from "~/utils/user";

import { loginBySub } from "../../utils/auth";

test.describe("Development Program Interest", { tag: "@uat" }, () => {
  test.describe.configure({ mode: "serial" });
  test.slow();
  let applicantEmployee: User | undefined;
  let crossCommunityApplicant: User | undefined;
  let communityAdminEmployee: User | undefined;
  let communityInterest: CommunityInterest | undefined;
  let communityInterestA: CommunityInterest | undefined;
  let communityInterestB: CommunityInterest | undefined;
  let devProgram: DevelopmentProgram | undefined;
  let crossExperience: EducationExperience | undefined;
  let applicantExperience: EducationExperience | undefined;
  let swapExperience: EducationExperience | undefined;
  const uniqueTestId = generateUniqueTestId();
  const isUat = !!process.env.TESTING_ENDPOINT_SECRET;
  const applicantSub = `playwright.sub.${uniqueTestId}.applicantEmployee`;
  const crossCommunityApplicantSub = `playwright.sub.${uniqueTestId}.crossCommunityApplicant`;
  const communityAdminSub = `playwright.sub.${uniqueTestId}.communityAdmin`;
  let platformAdminCtx: GraphQLContext,
    communityAdminCtx: GraphQLContext,
    applicantCtx: GraphQLContext,
    crossCommunityApplicantCtx: GraphQLContext;

  test.beforeAll(async () => {
    platformAdminCtx = await graphql.newContext();
    [applicantEmployee, crossCommunityApplicant, communityAdminEmployee] =
      await Promise.all([
        ...[applicantSub, crossCommunityApplicantSub].map((sub) =>
          createUserWithRoles(platformAdminCtx, {
            user: {
              email: `${sub}@example.org`,
              sub,
              isGovEmployee: true,
              workEmail: `${sub}@gc.ca`,
              workEmailVerifiedAt: nowUTCDateTime(),
            },
            // UAT still needs "applicant" until #18765 is released there
            roles: isUat ? ["base_user", "applicant"] : ["base_user"],
          }),
        ),
        createUserWithRoles(platformAdminCtx, {
          user: {
            email: `${communityAdminSub}@example.org`,
            sub: communityAdminSub,
          },
          roles: ["base_user"],
        }),
      ]);
    if (!applicantEmployee || !crossCommunityApplicant)
      throw new Error("Applicant user creation failed");
    if (!communityAdminEmployee)
      throw new Error("Community admin user creation failed");
    [applicantCtx, crossCommunityApplicantCtx, communityAdminCtx] =
      await Promise.all([
        graphql.newContext(applicantSub),
        graphql.newContext(crossCommunityApplicantSub),
        graphql.newContext(communityAdminSub),
      ]);
    const [
      communityA,
      communityB,
      createdDevProgram,
      createdCrossExperience,
      createdApplicantExperience,
      createdSwapExperience,
    ] = await Promise.all([
      createCommunity(platformAdminCtx, {
        key: `playwright-cross-community-a-${uniqueTestId}`,
        name: {
          en: `Cross Community A EN ${uniqueTestId}`,
          fr: `Cross Community A FR ${uniqueTestId}`,
        },
        description: {
          en: `Description for Cross community A EN ${uniqueTestId}`,
          fr: `Description for Cross community A FR ${uniqueTestId}`,
        },
      }),
      createCommunity(platformAdminCtx, {
        key: `playwright-cross-community-b-${uniqueTestId}`,
        name: {
          en: `Cross Community B EN ${uniqueTestId}`,
          fr: `Cross Community B FR ${uniqueTestId}`,
        },
        description: {
          en: `Description for Cross community B EN ${uniqueTestId}`,
          fr: `Description for Cross community B FR ${uniqueTestId}`,
        },
      }),
      createDevelopmentProgram(platformAdminCtx, {
        developmentProgram: {
          name: {
            en: `Playwright dev program EN ${uniqueTestId}`,
            fr: `Playwright dev program FR ${uniqueTestId}`,
          },
          descriptionForProfile: {
            en: `Playwright dev program description EN ${uniqueTestId}`,
            fr: `Playwright dev program description FR ${uniqueTestId}`,
          },
        },
      }),
      createEducationExperience(crossCommunityApplicantCtx, {
        userId: crossCommunityApplicant.id,
        educationExperience: {
          institution: `Cross-community University ${uniqueTestId}`,
          areaOfStudy: "Computer Science",
          startDate: "2018-09-01",
          endDate: "2022-05-01",
        },
      }),
      createEducationExperience(applicantCtx, {
        userId: applicantEmployee.id,
        educationExperience: {
          institution: `Playwright University ${uniqueTestId}`,
          areaOfStudy: "Computer Science",
          startDate: "2018-09-01",
          endDate: "2022-05-01",
        },
      }),
      createEducationExperience(crossCommunityApplicantCtx, {
        userId: crossCommunityApplicant.id,
        educationExperience: {
          institution: `Swap University ${uniqueTestId}`,
          areaOfStudy: "Data Science",
          startDate: "2019-09-01",
          endDate: "2023-05-01",
        },
      }),
    ]);
    if (!communityA) throw new Error("Community A creation failed");
    if (!communityB) throw new Error("Community B creation failed");
    if (!createdDevProgram)
      throw new Error("Development program creation failed");
    if (
      !createdCrossExperience ||
      !createdApplicantExperience ||
      !createdSwapExperience
    )
      throw new Error("Education experience creation failed");
    devProgram = createdDevProgram;
    crossExperience = createdCrossExperience;
    applicantExperience = createdApplicantExperience;
    swapExperience = createdSwapExperience;
    await Promise.all([
      assignCommunityAdminRole(platformAdminCtx, {
        userId: communityAdminEmployee.id,
        teamId: communityA.teamIdForRoleAssignment!,
      }),
      assignCommunityAdminRole(platformAdminCtx, {
        userId: communityAdminEmployee.id,
        teamId: communityB.teamIdForRoleAssignment!,
      }),
    ]);
    await Promise.all([
      createCommunityDevelopmentProgram(communityAdminCtx, {
        communityId: communityA.id,
        developmentProgramId: devProgram.id,
      }),
      createCommunityDevelopmentProgram(communityAdminCtx, {
        communityId: communityB.id,
        developmentProgramId: devProgram.id,
      }),
    ]);
    [communityInterestA, communityInterest] = await Promise.all([
      createCommunityInterest(crossCommunityApplicantCtx, {
        userId: crossCommunityApplicant.id,
        communityInterest: {
          communityId: communityA.id,
          consentToShareProfile: true,
          jobInterest: true,
          trainingInterest: true,
        },
        developmentPrograms: [
          {
            developmentProgramId: devProgram.id,
            participationStatus:
              DevelopmentProgramParticipationStatus.Completed,
            educationExperienceId: crossExperience.id,
          },
        ],
      }),
      createCommunityInterest(applicantCtx, {
        userId: applicantEmployee.id,
        communityInterest: {
          communityId: communityA.id,
          consentToShareProfile: true,
          jobInterest: true,
          trainingInterest: true,
        },
        developmentPrograms: [
          {
            developmentProgramId: devProgram.id,
            participationStatus:
              DevelopmentProgramParticipationStatus.NotInterested,
          },
        ],
      }),
    ]);
    communityInterestB = await createCommunityInterest(
      crossCommunityApplicantCtx,
      {
        userId: crossCommunityApplicant.id,
        communityInterest: {
          communityId: communityB.id,
          consentToShareProfile: true,
          jobInterest: true,
          trainingInterest: true,
        },
      },
    );
    if (!communityInterest)
      throw new Error("Community interest creation failed");
    if (!communityInterestB)
      throw new Error("Community Interest B creation failed");
  });

  test.afterAll(async () => {
    if (communityInterest?.id) {
      await deleteCommunityInterest(applicantCtx, {
        id: communityInterest.id,
      });
    }
    if (communityInterestA?.id) {
      await deleteCommunityInterest(crossCommunityApplicantCtx, {
        id: communityInterestA.id,
      });
    }
    if (communityInterestB?.id) {
      await deleteCommunityInterest(crossCommunityApplicantCtx, {
        id: communityInterestB.id,
      });
    }
    if (applicantEmployee?.id) {
      await deleteUser(platformAdminCtx, { id: applicantEmployee.id });
    }
    if (crossCommunityApplicant?.id) {
      await deleteUser(platformAdminCtx, { id: crossCommunityApplicant.id });
    }
    if (communityAdminEmployee?.id) {
      await deleteUser(platformAdminCtx, { id: communityAdminEmployee.id });
    }
  });

  test("Opening a second community interest pre-populates completed status and linked experience from the shared dev program record", async ({
    appPage,
  }) => {
    await loginBySub(appPage.page, crossCommunityApplicantSub);
    await appPage.page.goto(
      `/en/applicant/community-interests/${communityInterestB?.id}`,
    );
    await appPage.waitForGraphqlResponse("UpdateCommunityInterest_Query");
    await expect(
      appPage.page.getByRole("radio", { name: /successfully completed/i }),
    ).toBeChecked();

    await expect(
      appPage.page.getByText(crossExperience?.areaOfStudy ?? ""),
    ).toBeVisible();
  });

  test("Development program section is visible with participation options", async ({
    appPage,
  }) => {
    await loginBySub(appPage.page, applicantSub);
    await appPage.page.goto(
      `/en/applicant/community-interests/${communityInterest?.id}`,
    );
    await appPage.waitForGraphqlResponse("UpdateCommunityInterest_Query");

    const programName = devProgram?.name?.en ?? "";
    await expect(
      appPage.page.getByRole("heading", { name: programName, level: 3 }),
    ).toBeVisible();

    await expect(
      appPage.page.getByRole("group", {
        name: new RegExp(`Program participation.*${programName}`, "i"),
      }),
    ).toBeVisible();

    await expect(
      appPage.page.getByRole("radio", {
        name: /not interested right now/i,
      }),
    ).toBeVisible();
    await expect(
      appPage.page.getByRole("radio", {
        name: /interested in participating/i,
      }),
    ).toBeVisible();
    await expect(
      appPage.page.getByRole("radio", {
        name: /successfully completed/i,
      }),
    ).toBeVisible();
    await expect(
      appPage.page.getByRole("radio", {
        name: /currently enrolled/i,
      }),
    ).toBeVisible();
  });

  test("Selecting 'completed' shows link experience controls", async ({
    appPage,
  }) => {
    await loginBySub(appPage.page, applicantSub);
    await appPage.page.goto(
      `/en/applicant/community-interests/${communityInterest?.id}`,
    );
    await appPage.waitForGraphqlResponse("UpdateCommunityInterest_Query");

    await appPage.page
      .getByRole("radio", { name: /successfully completed/i })
      .click();

    await expect(
      appPage.page.getByRole("button", { name: /link existing experience/i }),
    ).toBeVisible();

    await expect(
      appPage.page.getByRole("link", { name: /add a new experience/i }),
    ).toBeVisible();
  });

  test("Link experience dialog has correct content and allows linking", async ({
    appPage,
  }) => {
    await loginBySub(appPage.page, applicantSub);
    await appPage.page.goto(
      `/en/applicant/community-interests/${communityInterest?.id}`,
    );
    await appPage.waitForGraphqlResponse("UpdateCommunityInterest_Query");

    await appPage.page
      .getByRole("radio", { name: /successfully completed/i })
      .click();

    await appPage.page
      .getByRole("button", { name: /link existing experience/i })
      .click();

    const dialog = appPage.page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await expect(
      dialog.getByRole("heading", {
        name: new RegExp(devProgram?.name?.en ?? "", "i"),
      }),
    ).toBeVisible();

    const devProgramDescription = devProgram?.descriptionForProfile?.en ?? "";
    await expect(dialog.getByText(devProgramDescription)).toBeVisible();

    await expect(
      dialog.getByRole("combobox", {
        name: /select education or certificate experience/i,
      }),
    ).toBeVisible();

    const expLabel = `${applicantExperience?.institution} – ${applicantExperience?.areaOfStudy}`;
    await dialog
      .getByRole("combobox", {
        name: /select education or certificate experience/i,
      })
      .selectOption({ label: expLabel });

    await dialog.getByRole("button", { name: /link experience/i }).click();
    await expect(dialog).toBeHidden();

    await expect(
      appPage.page.getByText(applicantExperience?.areaOfStudy ?? ""),
    ).toBeVisible();
  });

  test("Linked education experience can be swapped for the completed development program in any community interest", async ({
    appPage,
  }) => {
    const communityInterestPage = new CommunityInterestPage(appPage.page);
    await loginBySub(appPage.page, crossCommunityApplicantSub);

    await test.step("Open the swap experience dialog from the linked education experience in community B", async () => {
      await appPage.page.goto(
        `/en/applicant/community-interests/${communityInterestB?.id}`,
      );
      await appPage.waitForGraphqlResponse("UpdateCommunityInterest_Query");
      await expect(
        appPage.page.getByRole("heading", {
          name: new RegExp(crossExperience?.areaOfStudy ?? ""),
        }),
      ).toBeVisible();
      await communityInterestPage.openLinkExperienceDialog("swap");
    });

    await test.step("Select a different education experience from the dropdown, link it and save", async () => {
      await communityInterestPage.selectAndLinkEducationExperience(
        `${swapExperience?.institution} – ${swapExperience?.areaOfStudy}`,
      );
      await communityInterestPage.saveCommunityInterest();
    });

    for (const [community, interestId] of [
      ["B", communityInterestB?.id],
      ["A", communityInterestA?.id],
    ]) {
      await test.step(`Swapped education experience is linked in community ${community}`, async () => {
        await appPage.page.goto(
          `/en/applicant/community-interests/${interestId}`,
        );
        await appPage.waitForGraphqlResponse("UpdateCommunityInterest_Query");
        await expect(
          appPage.page.getByRole("heading", {
            name: new RegExp(swapExperience?.areaOfStudy ?? ""),
          }),
        ).toBeVisible();
        await expect(
          appPage.page.getByRole("heading", {
            name: new RegExp(crossExperience?.areaOfStudy ?? ""),
          }),
        ).toBeHidden();
      });
    }
  });

  test("New education experience can be added and linked when the development program changes from not interested to completed", async ({
    appPage,
  }) => {
    const communityInterestPage = new CommunityInterestPage(appPage.page);
    const newExperience = {
      institution: `New Experience University ${uniqueTestId}`,
      areaOfStudy: "Software Engineering",
      startDate: "2019-09-01",
      endDate: "2023-05-01",
    };
    await loginBySub(appPage.page, applicantSub);

    await test.step("Change community A development program from not interested to completed with a new linked education experience", async () => {
      await appPage.page.goto(
        `/en/applicant/community-interests/${communityInterest?.id}`,
      );
      await appPage.waitForGraphqlResponse("UpdateCommunityInterest_Query");
      await communityInterestPage.markDevelopmentProgramCompleted(
        devProgram?.name?.en ?? "",
      );
      await communityInterestPage.addAndLinkNewEducationExperience(
        newExperience,
      );
      await communityInterestPage.saveCommunityInterest();
    });

    await test.step("New education experience is linked after saving", async () => {
      await appPage.page.goto(
        `/en/applicant/community-interests/${communityInterest?.id}`,
      );
      await appPage.waitForGraphqlResponse("UpdateCommunityInterest_Query");
      await expect(
        appPage.page.getByRole("radio", { name: /successfully completed/i }),
      ).toBeChecked();
      await expect(
        appPage.page.getByRole("heading", {
          name: new RegExp(newExperience.areaOfStudy),
        }),
      ).toBeVisible();
    });
  });

  test("Linked experience can be removed", async ({ appPage }) => {
    const communityInterestPage = new CommunityInterestPage(appPage.page);
    await loginBySub(appPage.page, crossCommunityApplicantSub);

    await test.step("Remove the linked education experience in community B and save", async () => {
      await appPage.page.goto(
        `/en/applicant/community-interests/${communityInterestB?.id}`,
      );
      await appPage.waitForGraphqlResponse("UpdateCommunityInterest_Query");
      await communityInterestPage.removeLinkedEducationExperience();
      await expect(
        communityInterestPage.locators.linkExistingExperience,
      ).toBeVisible();
      await communityInterestPage.saveCommunityInterest();
    });

    await test.step("No education experience is linked after saving", async () => {
      await appPage.page.goto(
        `/en/applicant/community-interests/${communityInterestB?.id}`,
      );
      await appPage.waitForGraphqlResponse("UpdateCommunityInterest_Query");
      await expect(
        appPage.page.getByRole("radio", { name: /successfully completed/i }),
      ).toBeChecked();
      await expect(
        communityInterestPage.locators.linkExistingExperience,
      ).toBeVisible();
    });
  });
});
