import type {
  PoolSkill,
  SkillCategory,
} from "@gc-digital-talent/graphql/schema-types";

import { expect } from "~/fixtures";

import AppPage from "./AppPage";
import ExperiencePage from "./ExperiencePage";

/**
 * Pool Page
 *
 * Page containing utilities for interacting with pools
 */
class PoolPage extends AppPage {
  async gotoIndex() {
    await this.page.goto("/admin/pools");
  }

  async goToEdit(id: string) {
    await this.page.goto(`/admin/pools/${id}/edit`);
    await this.waitForGraphqlResponse("EditPoolPage");
  }

  async goToActivity(id: string) {
    await this.page.goto(`/admin/pools/${id}/activity`);
    await this.waitForGraphqlResponse("PoolActivityPage");
  }

  async openPool(id: string) {
    await this.page.goto(`/admin/pools/${id}`);
    await this.waitForGraphqlResponse("ViewPoolPage");
  }

  async createProcessTillEssentialSkills(
    community: string,
    groupAndLevel: string,
    processTitle: string,
    workStream: string,
    skills: { name: string; level: string }[],
  ) {
    await this.poolCreation(community, groupAndLevel);
    await this.editBasicInformation(processTitle, workStream);
    await this.editProcessNumber();
    await this.updateClosingDate();
    await this.updateCoreRequirements();
    await this.addEssentialSkills(skills);
  }

  async poolCreation(community: string, groupAndLevel: string) {
    await this.page.getByRole("link", { name: /create process/i }).click();
    await this.waitForGraphqlResponse("CreatePoolPage");

    const combo = this.page.getByRole("combobox", { name: /group and level/i });
    const value = await combo
      .locator("option", { hasText: new RegExp(`^${groupAndLevel}\\b`) })
      .first()
      .getAttribute("value");
    await combo.selectOption(value);

    await this.page
      .getByRole("combobox", { name: /department/i })
      .selectOption({ label: "Treasury Board of Canada Secretariat" });

    const communityCombo = this.page.getByRole("combobox", {
      name: /community/i,
    });
    const communityValue = await communityCombo
      .locator("option")
      .filter({ hasText: new RegExp(community, "i") })
      .first()
      .getAttribute("value");
    await communityCombo.selectOption(communityValue);

    await this.page.getByRole("button", { name: /create process/i }).click();
    await this.waitForGraphqlResponse("CreatePool");
    await this.verifyAlertUponSave(/recruitment process created successfully/i);
  }

  async editBasicInformation(processTitle: string, workStream: string) {
    await expect(
      this.page.getByRole("heading", {
        name: /advertisement information/i,
      }),
    ).toBeVisible();

    await this.page
      .getByRole("button", { name: /edit advertisement details/i })
      .click();

    await this.page.getByRole("radio", { name: /The public/i }).check();

    await this.page
      .getByRole("combobox", { name: /Work stream/i })
      .selectOption({ label: workStream });

    await this.page
      .getByRole("textbox", { name: /job title \(english\)/i })
      .fill(`${processTitle} (EN)`);

    await this.page
      .getByRole("textbox", { name: /job title \(french\)/i })
      .fill(`${processTitle} (FR)`);
    await this.page
      .getByRole("combobox", { name: /employment duration/i })
      .selectOption({ label: "Various" });

    await this.page
      .getByRole("button", { name: /save advertisement details/i })
      .click();
    await this.verifyAlertUponSave(/process updated successfully/i);
  }

  async editProcessNumber() {
    await this.page
      .getByRole("button", { name: /edit process number/i })
      .click();
    await this.page
      .getByRole("textbox", { name: /process number/i })
      .fill("123456");
    await this.page
      .getByRole("button", { name: /save process number/i })
      .click();
    await this.waitForGraphqlResponse("UpdatePool");
  }

  async updateClosingDate() {
    await this.page.getByRole("button", { name: /edit closing date/i }).click();

    const closingDate = this.page.getByRole("group", {
      name: /closing date/i,
    });
    await closingDate.getByRole("spinbutton", { name: /year/i }).fill("2500");
    await closingDate
      .getByRole("combobox", { name: /month/i })
      .selectOption("01");
    await closingDate.getByRole("spinbutton", { name: /day/i }).fill("1");
    await this.page.getByRole("button", { name: /save closing date/i }).click();
    await this.waitForGraphqlResponse("UpdatePool");
  }

  async updateCoreRequirements() {
    await this.page
      .getByRole("button", { name: /edit core requirements/i })
      .click();
    const processIntent = this.page.getByRole("group", {
      name: /process intent/i,
    });
    const hasProcessIntent = await processIntent.isVisible();

    if (hasProcessIntent) {
      await processIntent
        .getByRole("radio", { name: /create a pool of candidates/i })
        .check();
    }

    await this.page
      .getByRole("combobox", { name: /language requirement/i })
      .selectOption({ label: "English only" });
    await this.page
      .getByRole("combobox", { name: /security requirement/i })
      .selectOption({ label: "Reliability or higher" });
    await this.page
      .getByRole("button", { name: /save core requirements/i })
      .click();
    await this.waitForGraphqlResponse(
      hasProcessIntent ? "UpdateProcessCoreRequirements" : "UpdatePool",
    );
  }

  async addEssentialSkills(skills: { name: string; level: string }[]) {
    const experiencePageFixture = new ExperiencePage(this.page);
    for (const skill of skills) {
      await this.page
        .getByRole("button", { name: /add skill/i })
        .first()
        .click();
      await experiencePageFixture.addANewSkillToProfile(
        skill.name,
        skill.level,
      );
      await this.page.getByRole("button", { name: /add this skill/i }).click();
    }
  }

  async addAboutThisRole() {
    // Add your impact
    await this.page.getByRole("button", { name: /edit your impact/i }).click();
    const impactEn = this.page.getByLabel(/your impact \(English\)/i);
    await impactEn.click();
    await impactEn.fill("Playwright Test process (EN)");

    const impactFr = this.page.getByLabel(/your impact \(French\)/i);
    await impactFr.click();
    await impactFr.fill("Playwright Test process (FR)");
    await this.page.getByRole("button", { name: /save your impact/i }).click();
    await this.waitForGraphqlResponse("UpdatePool");

    // Add work tasks
    await this.page.getByRole("button", { name: /edit work tasks/i }).click();
    const workTasksEn = this.page.getByLabel(
      /common tasks in this role \(English\)/i,
    );
    await workTasksEn.click();
    await workTasksEn.fill("Playwright Test work tasks (EN)");
    const workTasksFr = this.page.getByLabel(
      /common tasks in this role \(French\)/i,
    );
    await workTasksFr.click();
    await workTasksFr.fill("Playwright Test work tasks (FR)");
    await this.page.getByRole("button", { name: /save work tasks/i }).click();
    await this.waitForGraphqlResponse("UpdatePool");
  }

  async addContactEmail(contactEmail: string) {
    await this.page
      .getByRole("button", { name: /edit contact email/i })
      .click();
    await this.page
      .getByRole("textbox", { name: /contact email/i })
      .fill(contactEmail);
    await this.page
      .getByRole("button", { name: /save contact email/i })
      .click();
    await this.waitForGraphqlResponse("UpdatePool");
  }

  async verifyAlertUponSave(alertMessage: string | RegExp) {
    await expect(this.page.getByRole("alert").last()).toContainText(
      alertMessage,
      { timeout: 10000 },
    );
  }

  async navigateBackToProcess(processTitle: string) {
    await this.page
      .getByRole("link", { name: processTitle })
      .click({ timeout: 10000 });
  }

  getPoolSkillIdsByCategories(
    poolSkills: PoolSkill[],
    categories: SkillCategory[],
  ): string[] {
    return poolSkills
      .filter(
        (ps) =>
          ps.skill?.category?.value !== undefined &&
          categories.includes(ps.skill.category.value),
      )
      .map((ps) => ps.id);
  }

  async updateClosingDateAfterPublished(closingDate: string) {
    const [year, month, day] = closingDate.split("-");
    await this.page
      .getByRole("button", { name: /change closing date/i })
      .click();
    await expect(
      this.page.getByRole("heading", {
        name: /change closing date/i,
        level: 2,
      }),
    ).toBeVisible();
    await this.page
      .getByRole("radio", { name: /extend closing date/i })
      .check();

    const endDateGroup = this.page.getByRole("group", { name: /end date/i });

    await endDateGroup.getByRole("spinbutton", { name: /year/i }).fill(year);

    await endDateGroup
      .getByRole("combobox", { name: /month/i })
      .selectOption(month);

    await endDateGroup.getByRole("spinbutton", { name: /day/i }).fill(day);

    await this.page
      .getByRole("button", { name: /change closing date/i })
      .click();
    await this.waitForGraphqlResponse("ExtendPool");
  }

  async verifyActivityLogContent(
    user?: { firstName?: string; lastName?: string },
    actions?: string[],
    entity?: string,
  ) {
    await this.page.reload();

    const fullName = `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim();

    for (const action of actions ?? []) {
      const rowRegex = new RegExp(
        `${fullName}.*${action}.*${entity ?? ""}`,
        "i",
      );

      await expect(this.page.getByText(rowRegex).first()).toBeVisible();
    }
  }

  async verifySearchActivityLog(searchTerm: string[]) {
    const searchInput = this.page.getByRole("textbox", {
      name: /Search by keyword/i,
    });
    await expect(searchInput).toBeVisible();
    for (const term of searchTerm) {
      await searchInput.fill(term);
      await this.page
        .getByRole("button", { name: /search/i })
        .last()
        .click();
      const searchResult = this.page.getByText(new RegExp(term, "i")).first();
      await expect(searchResult).toBeVisible();
    }
    await this.page.getByRole("button", { name: /reset search/i }).click();
  }

  async applyFiltersInActivityLog(filters: {
    assessmentTeamMember?: string;
    fromDate?: string;
    toDate?: string;
    candidateName?: string;
    processDetail?: string;
  }) {
    const {
      assessmentTeamMember,
      fromDate,
      toDate,
      candidateName,
      processDetail,
    } = filters;
    // Open the Filters
    await this.page.getByRole("button", { name: /filters/i }).click();
    await expect(
      this.page.getByRole("heading", { name: /select filters/i }),
    ).toBeVisible();
    const selectCustomOption = async (
      roleName: string | RegExp,
      value: string,
    ) => {
      const combobox = this.page.getByRole("combobox", { name: roleName });
      await combobox.click();
      await combobox.fill(value);
      await this.page
        .getByRole("listbox")
        .getByRole("option", { name: value })
        .click();
    };
    // Select Assessment Team Member
    if (assessmentTeamMember) {
      await selectCustomOption(/assessment team member/i, assessmentTeamMember);
    }
    // Select from and to dates
    const fillDate = async (sectionLabel: "From" | "To", dateStr: string) => {
      const [year, month, day] = dateStr.split("-");
      const section = this.page
        .getByRole("group")
        .filter({ hasText: sectionLabel });
      await section.getByRole("spinbutton", { name: /year/i }).fill(year);
      await section
        .getByRole("combobox", { name: /month/i })
        .selectOption(month);
      await section.getByRole("spinbutton", { name: /day/i }).fill(day);
    };
    if (fromDate) await fillDate("From", fromDate);
    if (toDate) await fillDate("To", toDate);
    // Select Candidate Name
    if (candidateName) {
      await selectCustomOption(/candidate name/i, candidateName);
    }
    // Select Process Detail (Action)
    if (processDetail) {
      await selectCustomOption(/action/i, processDetail);
    }
    await this.page.getByRole("button", { name: /show results/i }).click();
  }

  async resetFiltersInActivityLog() {
    await this.page.getByRole("button", { name: /filters/i }).click();
    await this.page.getByRole("button", { name: /reset filters/i }).click();
    await expect(
      this.page
        .getByRole("heading", { name: /activity log/i, level: 2 })
        .first(),
    ).toBeVisible();
  }
}
export default PoolPage;
