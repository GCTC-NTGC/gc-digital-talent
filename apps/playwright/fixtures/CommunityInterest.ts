import { expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import type { EducationExperienceInput } from "@gc-digital-talent/graphql/schema-types";

import AppPage from "./AppPage";
import ExperiencePage from "./ExperiencePage";

const FIELD = {
  SAVE_CHANGES: "saveChanges",
  LINK_EXISTING_EXPERIENCE: "linkExistingExperience",
  ADD_NEW_EXPERIENCE: "addNewExperience",
  EDIT_LINKED_EXPERIENCE: "editLinkedExperience",
  SWAP_EXPERIENCE: "swapExperience",
  REMOVE_EXPERIENCE: "removeExperience",
  LINK_EXPERIENCE_DIALOG: "linkExperienceDialog",
  EXPERIENCE_SELECT: "experienceSelect",
  LINK_EXPERIENCE: "linkExperience",
} as const;

type ObjectValues<T> = T[keyof T];
export type Field = ObjectValues<typeof FIELD>;

/**
 * CommunityInterest
 *
 * Page containing utilities to interact with community interests
 */
class CommunityInterest extends AppPage {
  readonly locators: Record<Field, Locator>;

  constructor(page: Page) {
    super(page);
    const linkExperienceDialog = page.getByRole("dialog");
    this.locators = {
      [FIELD.SAVE_CHANGES]: page.getByRole("button", { name: /save changes/i }),
      [FIELD.LINK_EXISTING_EXPERIENCE]: page.getByRole("button", {
        name: /link existing experience/i,
      }),
      [FIELD.ADD_NEW_EXPERIENCE]: page.getByRole("link", {
        name: /add a new experience/i,
      }),
      [FIELD.EDIT_LINKED_EXPERIENCE]: page.getByRole("button", {
        name: /edit linked education experience/i,
      }),
      [FIELD.SWAP_EXPERIENCE]: page.getByRole("menuitem", {
        name: /swap experience/i,
      }),
      [FIELD.REMOVE_EXPERIENCE]: page.getByRole("menuitem", {
        name: /remove experience/i,
      }),
      [FIELD.LINK_EXPERIENCE_DIALOG]: linkExperienceDialog,
      [FIELD.EXPERIENCE_SELECT]: linkExperienceDialog.getByRole("combobox", {
        name: /select education or certificate experience/i,
      }),
      [FIELD.LINK_EXPERIENCE]: linkExperienceDialog.getByRole("button", {
        name: /link experience/i,
      }),
    };
  }

  async createCommunityInterest(communityName: string, workStreamName: string) {
    await this.page
      .getByRole("combobox", { name: /functional community/i })
      .selectOption({ label: communityName });

    await this.page
      .getByRole("group", { name: /interest in job opportunities/i })
      .getByRole("radio", {
        name: /i’m interested in work opportunities within this community./i,
      })
      .click();

    await this.page
      .getByRole("group", { name: /interest in training and development/i })
      .getByRole("radio", {
        name: /i’m not interested in training opportunities right now./i,
      })
      .click();

    await this.page.getByRole("checkbox", { name: workStreamName }).click();

    await this.page
      .getByRole("checkbox", {
        name: `I agree that by adding the ${communityName} to my profile that my information will be shared with talent managers, HR staff, and hiring managers in this functional community.`,
      })
      .click();

    await this.page.getByRole("button", { name: /save changes/i }).click();
  }

  async saveCommunityInterest() {
    await Promise.all([
      this.waitForGraphqlResponse(
        "UpdateCommunityInterestWithDevelopmentPrograms",
      ),
      this.locators[FIELD.SAVE_CHANGES].click(),
    ]);
  }

  async markDevelopmentProgramCompleted(programName: string) {
    await this.page
      .getByRole("group", {
        name: new RegExp(`Program participation.*${programName}`, "i"),
      })
      .getByRole("radio", { name: /successfully completed/i })
      .click();
  }

  async openLinkExperienceDialog(action: "link" | "swap") {
    switch (action) {
      case "swap":
        await this.locators[FIELD.EDIT_LINKED_EXPERIENCE].click();
        await this.locators[FIELD.SWAP_EXPERIENCE].click();
        break;
      default:
        await this.locators[FIELD.LINK_EXISTING_EXPERIENCE].click();
        break;
    }
    await expect(this.locators[FIELD.LINK_EXPERIENCE_DIALOG]).toBeVisible();
  }

  async selectAndLinkEducationExperience(experienceLabel: string) {
    await this.locators[FIELD.EXPERIENCE_SELECT].selectOption({
      label: experienceLabel,
    });
    await this.locators[FIELD.LINK_EXPERIENCE].click();
    await expect(this.locators[FIELD.LINK_EXPERIENCE_DIALOG]).toBeHidden();
  }

  async removeLinkedEducationExperience() {
    await this.locators[FIELD.EDIT_LINKED_EXPERIENCE].click();
    await this.locators[FIELD.REMOVE_EXPERIENCE].click();
  }

  async addAndLinkNewEducationExperience(input: EducationExperienceInput) {
    const [experienceTab] = await Promise.all([
      this.page.waitForEvent("popup"),
      this.locators[FIELD.ADD_NEW_EXPERIENCE].click(),
    ]);
    await new ExperiencePage(experienceTab).addEducationExperience(input);
    await experienceTab.close();
    await this.openLinkExperienceDialog("link");
    await this.selectAndLinkEducationExperience(
      `${input.institution} – ${input.areaOfStudy}`,
    );
  }

  async reviewCommunityInterest(name: string) {
    // reviews the dialog on the applicant dashboard
    await this.page
      .getByRole("button", { name: /functional communities/i })
      .click();

    await this.page
      .getByRole("button", { name: `view your ${name} interests` })
      .click();
  }

  async editCommunityInterest(name: string) {
    await this.page
      .getByRole("button", { name: `view your ${name} interests` })
      .click();

    await this.page.getByRole("link", { name: /edit this community/i }).click();
  }

  async removeCommunityInterest() {
    await this.page.getByRole("button", { name: /remove community/i }).click();

    // Click the remove community alert
    await this.page.getByRole("button", { name: /remove community/i }).click();
  }
}
export default CommunityInterest;
