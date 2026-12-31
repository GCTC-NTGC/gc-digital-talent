import { test, expect } from "~/fixtures";
import ExperiencePage from "~/fixtures/ExperiencePage";
import { loginBySub } from "~/utils/auth";
import graphql from "~/utils/graphql";
import { generateUniqueTestId } from "~/utils/id";
import { me } from "~/utils/user";

const applicantSub =
  process.env.PLAYWRIGHT_APPLICANT_SUB ?? "applicant@test.com";
const uniqueTestId = generateUniqueTestId();
const studyIn = `Playwright Test Learning (${uniqueTestId})`;

test.afterEach(async ({ appPage }) => {
  const applicantCtx = await graphql.newContext(applicantSub);
  const applicant = await me(applicantCtx, {});

  const workExperience = applicant.experiences?.find((ex) =>
    Boolean(ex && "areaOfStudy" in ex && ex.areaOfStudy === studyIn),
  );
  if (workExperience) {
    const experiencePage = new ExperiencePage(appPage.page);
    await experiencePage.removeExperience(workExperience.id);
  }
});

test(
  "Can create education experience",
  { tag: "@uat" },
  async ({ appPage }) => {
    const experiencePage = new ExperiencePage(appPage.page);
    await loginBySub(experiencePage.page, applicantSub);

    await experiencePage.addEducationExperience({
      areaOfStudy: studyIn,
      startDate: "2001-01",
      endDate: "2004-12",
    });

    await expect(experiencePage.page.getByRole("alert").last()).toContainText(
      /successfully added experience/i,
    );
  },
);
