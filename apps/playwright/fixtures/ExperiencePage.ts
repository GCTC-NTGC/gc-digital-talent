import { expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import type {
  WorkExperienceInput,
  PersonalExperienceInput,
  CommunityExperienceInput,
  AwardExperienceInput,
  EducationExperienceInput,
} from "@gc-digital-talent/graphql/schema-types";

import AppPage from "./AppPage";

export type ExperienceType =
  | "award"
  | "community"
  | "education"
  | "personal"
  | "work";

const FIELD = {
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
 * Experience Page
 *
 * Page containing a utilities to interact with experiences
 */
class ExperiencePage extends AppPage {
  readonly typeLocator: Locator;
  readonly locators: Record<Field, Locator>;

  constructor(page: Page) {
    super(page);
    this.typeLocator = page.getByRole("combobox", { name: /experience type/i });
    const linkExperienceDialog = page.getByRole("dialog");
    this.locators = {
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

  async goToIndex() {
    await this.page.goto("/en/applicant/career-timeline");
    await this.waitForGraphqlResponse("CareerExperiencePage");
  }

  async create() {
    await this.page.goto("/en/applicant/career-timeline/create");
    await this.waitForGraphqlResponse("ExperienceFormData");
  }

  async edit(id: string) {
    await this.page.goto(`/en/applicant/career-timeline/${id}/edit`);
    await this.waitForGraphqlResponse("EditExperienceTypeFormData");
  }

  async addExternalWorkExperience(input: WorkExperienceInput) {
    await this.create();
    await this.typeLocator.selectOption("work");

    await this.page
      .getByRole("textbox", { name: /job title/i })
      .fill(input.role ?? "test role");

    if (!input.endDate) {
      await this.page
        .getByRole("radio", { name: /currently active in this role/i })
        .click();
    } else {
      await this.page
        .getByRole("radio", { name: /role I held in the past/i })
        .click();
    }

    await this.fillDate(input.startDate);

    if (input.endDate) {
      await this.fillDate(input.endDate, true);
    }

    await this.page
      .getByRole("group", { name: /employment category/i })
      .getByRole("radio", {
        name: /external organization/i,
      })
      .click();

    await this.page
      .getByRole("textbox", { name: /organization/i })
      .or(this.page.getByRole("combobox", { name: /organization/i }))
      .first()
      .fill(input.organization ?? "test org");

    await this.page
      .getByRole("textbox", { name: /team or division/i })
      .fill(input.division ?? "test team");

    await this.page
      .getByRole("group", { name: /size of the organization/i })
      .getByRole("radio", {
        name: /1-35 employees/i,
      })
      .click();

    await this.page
      .getByRole("group", { name: /seniority of the role/i })
      .getByRole("radio", {
        name: /intern or co-op/i,
      })
      .click();

    await this.page
      .getByRole("textbox", { name: /key tasks/i })
      .fill(input.details ?? "test details");

    await this.page.getByRole("button", { name: /add work streams/i }).click();

    await this.page
      .getByRole("combobox", { name: /functional communities/i })
      .selectOption({ label: "Digital Community" });

    await this.page
      .getByRole("group", { name: /work streams/i })
      .getByRole("checkbox", {
        name: /security/i,
      })
      .click();
    await this.page.getByRole("button", { name: /add work streams/i }).click();

    await this.save();
    await this.waitForGraphqlResponse("CreateWorkExperience");
  }

  async addGovStudentWorkExperience(input: WorkExperienceInput) {
    await this.create();
    await this.typeLocator.selectOption("work");

    await this.page
      .getByRole("textbox", { name: /job title/i })
      .fill(input.role ?? "test role");

    await this.page
      .getByRole("radio", { name: /currently active in this role/i })
      .click();

    await this.fillDate(input.startDate);

    await this.page
      .getByRole("group", { name: /employment category/i })
      .getByRole("radio", {
        name: /government of canada/i,
      })
      .click();

    await this.page
      .getByRole("combobox", {
        name: /organization/i,
      })
      .click();
    await this.page
      .getByRole("option", {
        name: "Treasury Board of Canada Secretariat",
      })
      .click();

    await this.page
      .getByRole("textbox", { name: /team or division/i })
      .fill(input.division ?? "test team");

    await this.page
      .getByRole("group", { name: /employment type/i })
      .getByRole("radio", {
        name: /student/i,
      })
      .click();

    // Ensure label changes to "Prospective end date" when currently active in the role is selected
    await expect(
      this.page.getByRole("group", { name: /end date/i }),
    ).toContainText("Prospective end date");

    await this.fillDate(input.endDate, true);

    await this.page
      .getByRole("textbox", { name: /key tasks/i })
      .fill(input.details ?? "test details");

    await this.save();
    await this.waitForGraphqlResponse("CreateWorkExperience");
  }

  async addGovCasualWorkExperience(input: WorkExperienceInput) {
    await this.create();
    await this.typeLocator.selectOption("work");

    await this.page
      .getByRole("textbox", { name: /job title/i })
      .fill(input.role ?? "test role");

    if (!input.endDate) {
      await this.page
        .getByRole("radio", { name: /currently active in this role/i })
        .click();
    } else {
      await this.page
        .getByRole("radio", { name: /role I held in the past/i })
        .click();
    }

    await this.fillDate(input.startDate);

    if (input.endDate) {
      await this.fillDate(input.endDate, true);
    }

    await this.page
      .getByRole("group", { name: /employment category/i })
      .getByRole("radio", {
        name: /government of canada/i,
      })
      .click();

    await this.page
      .getByRole("combobox", {
        name: /organization/i,
      })
      .click();
    await this.page
      .getByRole("option", {
        name: "Treasury Board of Canada Secretariat",
      })
      .click();

    await this.page
      .getByRole("textbox", { name: /team or division/i })
      .fill(input.division ?? "test team");

    await this.page
      .getByRole("group", { name: /employment type/i })
      .getByRole("radio", {
        name: /casual/i,
      })
      .click();

    await this.page.getByRole("combobox", { name: /group/i }).click();
    await this.page.getByRole("option", { name: "IT", exact: true }).click();
    await this.page
      .getByRole("combobox", { name: /level/i })
      .selectOption({ label: "1" });

    await this.page
      .getByRole("group", { name: /employment type/i })
      .getByRole("radio", {
        name: /casual/i,
      })
      .click();

    await this.page
      .getByRole("textbox", { name: /key tasks/i })
      .fill(input.details ?? "test details");

    await this.save();
    await this.waitForGraphqlResponse("CreateWorkExperience");
  }

  async addGovTermOrIndeterminateWorkExperience(
    input: WorkExperienceInput,
    save = true,
  ) {
    await this.create();
    await this.typeLocator.selectOption("work");

    await this.page
      .getByRole("textbox", { name: /job title/i })
      .fill(input.role ?? "test role");

    if (!input.endDate) {
      await this.page
        .getByRole("radio", { name: /currently active in this role/i })
        .click();
    } else {
      await this.page
        .getByRole("radio", { name: /role I held in the past/i })
        .click();
    }

    await this.fillDate(input.startDate);

    if (input.endDate) {
      await this.fillDate(input.endDate, true);
    }

    await this.page
      .getByRole("group", { name: /employment category/i })
      .getByRole("radio", {
        name: /government of canada/i,
      })
      .click();

    await this.page
      .getByRole("combobox", {
        name: /organization/i,
      })
      .click();
    await this.page
      .getByRole("option", {
        name: "Treasury Board of Canada Secretariat",
      })
      .click();

    await this.page
      .getByRole("textbox", { name: /team or division/i })
      .fill(input.division ?? "test team");

    // Set the employment type to "Term"
    await this.page
      .getByRole("group", { name: /employment type/i })
      .getByRole("radio", {
        name: /^term$/i,
      })
      .click();

    // Ensure position type group disappears when employment type is "Term"
    await expect(
      this.page.getByRole("group", { name: /position type/i }),
    ).toBeHidden();

    // Change the employment type to "Indeterminate"
    await this.page
      .getByRole("group", { name: /employment type/i })
      .getByRole("radio", {
        name: /^indeterminate$/i,
      })
      .click();

    await this.page
      .getByRole("group", { name: /position type/i })
      .getByRole("radio", {
        name: /substantive/i,
      })
      .click();

    await this.page.getByRole("combobox", { name: /group/i }).click();
    await this.page.getByRole("option", { name: "IT", exact: true }).click();
    await this.page
      .getByRole("combobox", { name: /level/i })
      .selectOption({ label: "1" });

    await this.page
      .getByRole("textbox", { name: /key tasks/i })
      .fill(input.details ?? "test details");

    if (save) {
      await this.save();
      await this.waitForGraphqlResponse("CreateWorkExperience");
    }
  }

  async addGovContractorWorkExperience(input: WorkExperienceInput) {
    await this.create();
    await this.typeLocator.selectOption("work");

    await this.page
      .getByRole("textbox", { name: /job title/i })
      .fill(input.role ?? "test role");

    if (!input.endDate) {
      await this.page
        .getByRole("radio", { name: /currently active in this role/i })
        .click();
    } else {
      await this.page
        .getByRole("radio", { name: /role I held in the past/i })
        .click();
    }

    await this.fillDate(input.startDate);

    if (input.endDate) {
      await this.fillDate(input.endDate, true);
    }

    await this.page
      .getByRole("group", { name: /employment category/i })
      .getByRole("radio", {
        name: /government of canada/i,
      })
      .click();

    await this.page
      .getByRole("combobox", {
        name: /organization/i,
      })
      .click();
    await this.page
      .getByRole("option", {
        name: "Treasury Board of Canada Secretariat",
      })
      .click();

    await this.page
      .getByRole("textbox", { name: /team or division/i })
      .fill(input.division ?? "test team");

    // Set the employment type to "Term"
    await this.page
      .getByRole("group", { name: /employment type/i })
      .getByRole("radio", {
        name: /contractor/i,
      })
      .click();

    await this.page
      .getByRole("group", { name: /seniority of the role/i })
      .getByRole("radio", {
        name: /intern or co-op/i,
      })
      .click();

    await this.page
      .getByRole("group", { name: /contractor type/i })
      .getByRole("radio", {
        name: /self-employed/i,
      })
      .click();

    // Ensure contracting firm or agency text input isn't rendered
    await expect(
      this.page.getByRole("textbox", { name: /contracting firm or agency/i }),
    ).toBeHidden();

    await this.page
      .getByRole("group", { name: /contractor type/i })
      .getByRole("radio", {
        name: /firm or agency/i,
      })
      .click();

    await this.page
      .getByRole("textbox", { name: /contracting firm or agency/i })
      .fill("test contracting firm");

    await this.page
      .getByRole("textbox", { name: /key tasks/i })
      .fill(input.details ?? "test details");

    await this.save();
    await this.waitForGraphqlResponse("CreateWorkExperience");
  }

  async addCafWorkExperience(input: WorkExperienceInput) {
    await this.create();
    await this.typeLocator.selectOption("work");

    await this.page
      .getByRole("textbox", { name: /job title/i })
      .fill(input.role ?? "test role");

    if (!input.endDate) {
      await this.page
        .getByRole("radio", { name: /currently active in this role/i })
        .click();
    } else {
      await this.page
        .getByRole("radio", { name: /role I held in the past/i })
        .click();
    }

    await this.fillDate(input.startDate);

    if (input.endDate) {
      await this.fillDate(input.endDate, true);
    }

    await this.page
      .getByRole("group", { name: /employment category/i })
      .getByRole("radio", {
        name: /canadian armed forces/i,
      })
      .click();

    await this.page
      .getByRole("group", { name: /employment type/i })
      .getByRole("radio", {
        name: /regular force/i,
      })
      .click();

    await this.page
      .getByRole("group", { name: /military force/i })
      .getByRole("radio", {
        name: /canadian army/i,
      })
      .click();

    await this.page
      .getByRole("group", { name: /rank category/i })
      .getByRole("radio", {
        name: /general or flag officer/i,
      })
      .click();

    await this.page
      .getByRole("textbox", { name: /key tasks/i })
      .fill(input.details ?? "test details");

    await this.save();
    await this.waitForGraphqlResponse("CreateWorkExperience");
  }

  async editWorkExperience(id: string, input: WorkExperienceInput) {
    await this.edit(id);

    await this.page
      .getByRole("textbox", { name: /job title/i })
      .fill(input.role ?? "edit test role");

    if (!input.endDate) {
      await this.page
        .getByRole("radio", { name: /currently active in this role/i })
        .click();
    } else {
      await this.page
        .getByRole("radio", { name: /role I held in the past/i })
        .click();
    }

    await this.fillDate(input.startDate);

    if (input.endDate) {
      await this.fillDate(input.endDate, true);
    }

    await this.page
      .getByRole("group", { name: /employment category/i })
      .getByRole("radio", {
        name: /government of canada/i,
      })
      .click();

    await this.page
      .getByRole("combobox", {
        name: /organization/i,
      })
      .click();
    await this.page
      .getByRole("option", {
        name: "Treasury Board of Canada Secretariat",
      })
      .click();

    await this.page
      .getByRole("textbox", { name: /team or division/i })
      .fill(input.division ?? "test team");

    await this.page
      .getByRole("group", { name: /employment type/i })
      .getByRole("radio", {
        name: /casual/i,
      })
      .click();

    await this.page.getByRole("combobox", { name: /group/i }).click();
    await this.page.getByRole("option", { name: "IT", exact: true }).click();
    await this.page
      .getByRole("combobox", { name: /level/i })
      .selectOption({ label: "1" });

    await this.page
      .getByRole("textbox", { name: /key tasks/i })
      .fill(input.details ?? "test details");

    await this.save();
    await this.waitForGraphqlResponse("UpdateWorkExperience");
  }

  async addPersonalExperience(input: PersonalExperienceInput) {
    await this.create();
    await this.typeLocator.selectOption("personal");

    await this.page
      .getByRole("textbox", { name: /the project or role/i })
      .fill(input.title ?? "test short title");

    if (!input.endDate) {
      await this.page
        .getByRole("radio", { name: /i'm currently active in this role/i })
        .click();
    } else {
      await this.page
        .getByRole("radio", { name: /this is a role i held in the past/i })
        .click();
      await this.fillDate(input.endDate, true);
    }
    await this.fillDate(input.startDate);

    await this.page
      .getByRole("textbox", { name: /organization, platform, or theme/i })
      .or(
        this.page.getByRole("combobox", {
          name: /organization, platform, or theme/i,
        }),
      )
      .first()
      .fill(input.organization ?? "test organization");

    await this.page
      .getByRole("textbox", { name: /learning description/i })
      .fill(input.learningDescription ?? "test learning description");

    await this.page
      .getByRole("checkbox", {
        name: /i agree to share this information with verified government of canada hiring managers and hr advisors who have access to this platform./i,
      })
      .click();

    await this.save();
    await this.waitForGraphqlResponse("CreatePersonalExperience");
  }

  async addCommunityExperience(input: CommunityExperienceInput) {
    await this.create();
    await this.typeLocator.selectOption("community");

    await this.page
      .getByRole("textbox", { name: /role or title/i })
      .fill(input.title ?? "test role");

    if (!input.endDate) {
      await this.page
        .getByRole("radio", { name: /i'm currently active in this role/i })
        .click();
    } else {
      await this.page
        .getByRole("radio", { name: /this is a role i held in the past/i })
        .click();
      await this.fillDate(input.endDate, true);
    }

    await this.fillDate(input.startDate);

    await this.page
      .getByLabel(/group, organization, or community/i)
      .fill(input?.organization ?? "test org");

    await this.page
      .getByRole("textbox", { name: /project or product/i })
      .fill(input?.project ?? "test project");

    await this.page
      .getByRole("textbox", { name: /key tasks and responsibilities/i })
      .fill(input.details ?? "test details");

    await this.save();
    await this.waitForGraphqlResponse("CreateCommunityExperience");
  }

  async addAwardExperience(input: AwardExperienceInput) {
    await this.create();
    await this.typeLocator.selectOption("award");
    await this.waitForGraphqlResponse("AwardOptions");

    await this.page
      .getByRole("textbox", { name: /title of the award/i })
      .fill(input.title ?? "test award title");

    await this.fillDate(input.awardedDate, false, /date awarded/i);

    await this.page
      .getByLabel(/issuing organization or institution/i)
      .fill(input?.issuedBy ?? "test org");

    await this.page
      .getByRole("group", { name: /recipient/i })
      .getByRole("radio", {
        name: /awarded to your team/i,
      })
      .click();

    await this.page
      .getByRole("group", { name: /scope of the award/i })
      .getByRole("radio", {
        name: /local award/i,
      })
      .click();

    await this.page
      .getByRole("textbox", { name: /additional details/i })
      .fill(input.details ?? "test details");

    await this.save();
    await this.waitForGraphqlResponse("CreateAwardExperience");
  }

  async addEducationExperience(input: EducationExperienceInput) {
    await this.create();
    await this.typeLocator.selectOption("education");

    await this.page
      .getByRole("group", {
        name: /type of education or certificate/i,
      })
      .getByRole("radio", { name: /degree, diploma, or certificate/i })
      .click();

    await this.page
      .getByRole("group", {
        name: /type of degree or diploma/i,
      })
      .getByRole("radio", { name: /PhD/i })
      .click();

    await this.page
      .getByLabel(/institution or school/i)
      .fill(input?.institution ?? "test institution");

    await this.page
      .getByRole("textbox", { name: /area of study/i })
      .fill(input?.areaOfStudy ?? "test area of study");

    await this.page
      .getByRole("textbox", { name: /thesis or dissertation/i })
      .fill(input?.thesisTitle ?? "test thesis title");

    if (!input.endDate) {
      await this.page
        .getByRole("group", {
          name: /completion status/i,
        })
        .getByRole("radio", { name: /in progress/i })
        .click();

      await this.fillDate(
        input.prospectiveEndDate,
        true,
        /prospective end date/i,
      );
    } else {
      await this.page
        .getByRole("group", {
          name: /completion status/i,
        })
        .getByRole("radio", { name: /completed with a credential/i })
        .click();

      await this.fillDate(input.endDate, true);
    }

    await this.fillDate(input.startDate);

    await this.page
      .getByRole("textbox", { name: /additional details/i })
      .fill(input.details ?? "test details");

    await this.save();
    await this.waitForGraphqlResponse("CreateEducationExperience");
  }

  async linkSkillToExperience(input: {
    experienceType: string;
    skill: string;
  }) {
    await this.page.getByRole("button", { name: "Add a skill" }).click();

    await this.page.getByRole("combobox", { name: /Skill/ }).click();

    await this.page.getByRole("combobox", { name: /Skill/ }).fill(input.skill);

    await this.page.getByRole("option", { name: input.skill }).click();

    await this.page.getByRole("button", { name: /add this skill/i }).click();
  }

  async save() {
    await this.page
      .getByRole("button", { name: /Save and return to my career timeline/i })
      .click();
  }

  async fillDate(d?: string | null, end?: boolean, label?: RegExp) {
    if (end && !d) {
      return;
    }

    const dArr = d?.split("-");
    if (dArr) {
      const startOrEnd = end ? /end date/i : /start date/i;
      const input = this.page.getByRole("group", {
        name: label ?? startOrEnd,
      });

      await input.getByRole("spinbutton", { name: /year/i }).fill(dArr[0]);
      await input
        .getByRole("combobox", { name: /month/i })
        .selectOption(dArr[1]);
    }
  }

  async addANewSkillToProfile(skill: string, skillLevel: string) {
    await this.page.getByRole("combobox", { name: /Skill/ }).fill(skill);
    await this.page.getByRole("option", { name: skill }).click();
    await this.page.getByRole("radio", { name: skillLevel }).check();
  }

  async removeExperience(experienceID: string) {
    await this.edit(experienceID);
    await this.page
      .getByRole("button", { name: /delete this experience/i })
      .click();
    await this.page.getByRole("button", { name: /delete/i }).click();
    await expect(this.page.getByRole("alert").last()).toContainText(
      /experience deleted/i,
    );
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

  linkedEducationExperience(areaOfStudy: string): Locator {
    return this.page.getByRole("heading", { name: areaOfStudy, exact: true });
  }

  async removeLinkedEducationExperience() {
    await this.locators[FIELD.EDIT_LINKED_EXPERIENCE].click();
    await this.locators[FIELD.REMOVE_EXPERIENCE].click();
  }

  async openAddNewExperienceTab(): Promise<Page> {
    const [experienceTab] = await Promise.all([
      this.page.waitForEvent("popup"),
      this.locators[FIELD.ADD_NEW_EXPERIENCE].click(),
    ]);
    return experienceTab;
  }
}

export default ExperiencePage;
