import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import type { Pool, PoolSkill } from "@gc-digital-talent/graphql/schema-types";
import {
  PoolSkillType,
  PositionDuration,
  ProcessIntent,
  SkillCategory,
  SkillLevel,
} from "@gc-digital-talent/graphql/schema-types";

import AppPage from "./AppPage";

const FIELD = {
  ARCHIVE: "archive",
} as const;

type ObjectValues<T> = T[keyof T];
export type Field = ObjectValues<typeof FIELD>;

type Locale = "en" | "fr";

const skillLevelNames: Record<
  Locale,
  Record<SkillCategory, Record<SkillLevel, string>>
> = {
  en: {
    [SkillCategory.Technical]: {
      [SkillLevel.Beginner]: "Entry-level",
      [SkillLevel.Intermediate]: "Intermediate",
      [SkillLevel.Advanced]: "Advanced",
      [SkillLevel.Lead]: "Lead",
    },
    [SkillCategory.Behavioural]: {
      [SkillLevel.Beginner]: "In early development",
      [SkillLevel.Intermediate]: "Moderately developed",
      [SkillLevel.Advanced]: "Strongly developed",
      [SkillLevel.Lead]: "Deep-level mastery",
    },
  },
  fr: {
    [SkillCategory.Technical]: {
      [SkillLevel.Beginner]: "Niveau d’entrée",
      [SkillLevel.Intermediate]: "Intermédiaire",
      [SkillLevel.Advanced]: "Avancé",
      [SkillLevel.Lead]: "Principal",
    },
    [SkillCategory.Behavioural]: {
      [SkillLevel.Beginner]: "À un stade initial de développement",
      [SkillLevel.Intermediate]: "Modérément développée",
      [SkillLevel.Advanced]: "Fortement développée",
      [SkillLevel.Lead]: "Maîtrise approfondie",
    },
  },
};

/**
 * JobPoster Page
 *
 * Page containing utilities for interacting with job posters
 */
class JobPosterPage extends AppPage {
  readonly locators: Record<Field, Locator>;

  constructor(page: Page) {
    super(page);
    this.locators = {
      [FIELD.ARCHIVE]: page.getByRole("main"),
    };
  }

  async goToArchived(id: string, locale: Locale = "en") {
    await this.page.goto(`/${locale}/jobs/closed/${id}`);
    await this.waitForGraphqlResponse("JobPosterArchive");
  }

  // Rich text is stored as HTML, so compare each paragraph or list item as it should read on the page
  private async expectRichText(html?: string | null) {
    const blocks = await this.page.evaluate((value) => {
      const body = new DOMParser().parseFromString(value, "text/html").body;
      const elements = Array.from(body.querySelectorAll("p, li:not(:has(p))"));
      return elements.length
        ? elements.map((element) => element.textContent ?? "")
        : [body.textContent ?? ""];
    }, html ?? "");
    for (const block of blocks.filter((text) => text.trim())) {
      await expect(
        this.locators[FIELD.ARCHIVE]
          .getByText(block.trim(), { exact: true })
          .first(),
      ).toBeVisible();
    }
  }

  private employmentLengthPart(
    count: number | null | undefined,
    locale: Locale,
    units: Record<Locale, [string, string]>,
  ) {
    return count ? `${count} ${units[locale][count === 1 ? 0 : 1]}` : null;
  }

  private skillLevelText(poolSkill: PoolSkill, locale: Locale) {
    const category = poolSkill.skill?.category.value ?? SkillCategory.Technical;
    const levelName = poolSkill.requiredLevel
      ? skillLevelNames[locale][category][poolSkill.requiredLevel]
      : "";
    const level = { en: `Level: ${levelName}`, fr: `Niveau : ${levelName}` }[
      locale
    ];
    switch (true) {
      case poolSkill.type?.value !== PoolSkillType.Essential:
        return level;
      case category === SkillCategory.Technical:
        return {
          en: `${level} ‐ Assessed during initial application`,
          fr: `${level} ‐ Évaluée lors de la demande initiale`,
        }[locale];
      default:
        return {
          en: `${level} ‐ Assessed at a later time`,
          fr: `${level} ‐ Évaluée ultérieurement`,
        }[locale];
    }
  }

  async validateArchiveSections(pool: Pool, locale: Locale = "en") {
    const isForPoolCandidates =
      pool.processIntent?.value === ProcessIntent.PoolCandidates;
    const positionDurationValues = (pool.positionDuration ?? []).map(
      (duration) => duration?.value,
    );
    const isPermanent = positionDurationValues.includes(
      PositionDuration.Permanent,
    );
    const isTemporary = positionDurationValues.includes(
      PositionDuration.Temporary,
    );

    const footnoteOrder = [
      "salaryRange",
      "deadline",
      "positionDuration",
      ...(isPermanent || isTemporary ? ["staffingMechanism"] : []),
      "processIntent",
      "officeLocation",
      ...(isForPoolCandidates ? [] : ["officePresence"]),
      "languageRequirement",
      "securityClearance",
    ];
    const footnote = (name: string) => footnoteOrder.indexOf(name) + 1;
    const positionDurationFootnote = footnote("positionDuration");
    const staffingMechanismFootnote = footnote("staffingMechanism");
    const processIntentFootnote = footnote("processIntent");
    const officeLocationFootnote = footnote("officeLocation");
    const officePresenceFootnote = footnote("officePresence");
    const languageFootnote = footnote("languageRequirement");
    const securityFootnote = footnote("securityClearance");

    await test.step("Employment details", async () => {
      const salaryRange = [
        pool.classification?.minSalary,
        pool.classification?.maxSalary,
      ]
        .filter(Boolean)
        .map((salary) =>
          new Intl.NumberFormat(`${locale}-CA`, {
            style: "currency",
            currency: "CAD",
            maximumFractionDigits: 0,
          }).format(salary ?? 0),
        )
        .join(" - ");
      const variousLocations = {
        en: "Various locations.",
        fr: "Divers emplacements.",
      }[locale];
      let officeLocations = [...(pool.locations ?? [])]
        .sort((a, b) => Number(b.isMainOffice) - Number(a.isMainOffice))
        .map(({ name, provinceTerritory }) =>
          [name?.[locale], provinceTerritory?.label?.[locale]]
            .filter(Boolean)
            .join(", "),
        )
        .filter(Boolean);
      switch (true) {
        case !!pool.exceedsLocationLimit:
          officeLocations = [...officeLocations, variousLocations];
          break;
        case isForPoolCandidates:
          officeLocations = [variousLocations];
          break;
        default:
          break;
      }
      const processIntent = pool.processIntent?.label?.[locale] ?? "";
      const numberOfPositions =
        pool.numberOfPositions ??
        pool.knownNumberOfPositions?.label?.[locale] ??
        "";
      const officePresence = (pool.officePresence ?? [])
        .map((presence) => presence?.label?.[locale])
        .join(", ");
      const numberOfPositionsItem = `
              - listitem:
                - paragraph: ${JSON.stringify({ en: `Number of positions: ${numberOfPositions}`, fr: `Nombre de postes : ${numberOfPositions}` }[locale].trim())}`;
      const officePresenceItem = `
              - listitem:
                - paragraph:
                  - text: ${JSON.stringify({ en: `In-office presence: ${officePresence}`, fr: `Présence au bureau : ${officePresence}` }[locale].trim())}
                  - link "[${officePresenceFootnote}]":
                    - /url: /${locale}/jobs/closed/${pool.id}#footnote-${officePresenceFootnote}`;
      const positionDurationLabel = [
        isPermanent
          ? { en: "Indeterminate", fr: "Durée indéterminée" }[locale]
          : null,
        isTemporary
          ? { en: "Specified period", fr: "Période déterminée" }[locale]
          : null,
      ]
        .filter(Boolean)
        .join(", ");
      const indeterminateStaffing = (pool.indeterminateType ?? [])
        .map((type) => type?.label?.[locale])
        .join(", ");
      const specificStaffing = (pool.specificStaffingType ?? [])
        .map((type) => type?.label?.[locale])
        .join(", ");
      const positionDurationItem = `
              - listitem:
                - paragraph:
                  - text: ${JSON.stringify({ en: `Position duration: ${positionDurationLabel}`, fr: `Durée du poste : ${positionDurationLabel}` }[locale].trim())}
                  - link "[${positionDurationFootnote}]":
                    - /url: /${locale}/jobs/closed/${pool.id}#footnote-${positionDurationFootnote}`;
      const indeterminateStaffingItem = `
              - listitem:
                - paragraph:
                  - text: ${JSON.stringify({ en: `Indeterminate staffing mechanisms: ${indeterminateStaffing}`, fr: `Mécanismes de dotation pour une durée indéterminée : ${indeterminateStaffing}` }[locale].trim())}
                  - link "[${staffingMechanismFootnote}]":
                    - /url: /${locale}/jobs/closed/${pool.id}#footnote-${staffingMechanismFootnote}`;
      const employmentLength = [
        this.employmentLengthPart(pool.employmentLengthYears, locale, {
          en: ["year", "years"],
          fr: ["an", "ans"],
        }),
        this.employmentLengthPart(pool.employmentLengthMonths, locale, {
          en: ["month", "months"],
          fr: ["mois", "mois"],
        }),
      ]
        .filter(Boolean)
        .join(", ");
      const specifiedPeriodItems = `
              - listitem:
                - paragraph:
                  - text: ${JSON.stringify({ en: `Specified period staffing mechanism: ${specificStaffing}`, fr: `Mécanismes de dotation pour une période déterminée : ${specificStaffing}` }[locale].trim())}
                  - link "[${staffingMechanismFootnote}]":
                    - /url: /${locale}/jobs/closed/${pool.id}#footnote-${staffingMechanismFootnote}
              - listitem:
                - paragraph: ${JSON.stringify({ en: `Employment length: ${employmentLength}`, fr: `Durée de l'emploi : ${employmentLength}` }[locale].trim())}`;
      await expect(this.locators[FIELD.ARCHIVE]).toMatchAriaSnapshot(
        {
          en: `
            - 'heading "Employment details" [level=2]'
            - list:
              - listitem:
                - paragraph: ${JSON.stringify(`Work category: ${pool.workStream?.name?.en}`)}
              - listitem:
                - paragraph: ${JSON.stringify(`Department: ${pool.department?.name?.en}`)}
              - listitem:
                - paragraph:
                  - text: ${JSON.stringify(`Salary range: ${salaryRange}`.trim())}
                  - link "[1]":
                    - /url: /en/jobs/closed/${pool.id}#footnote-1
              - listitem:
                - paragraph:
                  - text: "/Deadline: .+/"
                  - link "[2]":
                    - /url: /en/jobs/closed/${pool.id}#footnote-2${positionDurationItem}${isPermanent ? indeterminateStaffingItem : ""}${isTemporary ? specifiedPeriodItems : ""}
              - listitem:
                - paragraph:
                  - text: ${JSON.stringify(`Intent of this process: ${processIntent}`.trim())}
                  - link "[${processIntentFootnote}]":
                    - /url: /en/jobs/closed/${pool.id}#footnote-${processIntentFootnote}${isForPoolCandidates ? "" : numberOfPositionsItem}
              - listitem:
                - paragraph:
                  - text: ${JSON.stringify(`Office locations: ${officeLocations.join(". ")}`.trim())}
                  - link "[${officeLocationFootnote}]":
                    - /url: /en/jobs/closed/${pool.id}#footnote-${officeLocationFootnote}${isForPoolCandidates ? "" : officePresenceItem}
              - listitem:
                - paragraph:
                  - text: ${JSON.stringify(`Language requirement: ${pool.language?.label?.en}`)}
                  - link "[${languageFootnote}]":
                    - /url: /en/jobs/closed/${pool.id}#footnote-${languageFootnote}
              - listitem:
                - paragraph:
                  - text: ${JSON.stringify(`Security clearance: ${pool.securityClearance?.label?.en}`)}
                  - link "[${securityFootnote}]":
                    - /url: /en/jobs/closed/${pool.id}#footnote-${securityFootnote}
              - listitem:
                - paragraph: ${JSON.stringify(`Selection process number: ${pool.processNumber ?? ""}`.trim())}
          `,
          fr: `
            - heading "Information détaillée sur l'emploi" [level=2]
            - list:
              - listitem:
                - paragraph: ${JSON.stringify(`Catégorie de travail : ${pool.workStream?.name?.fr}`)}
              - listitem:
                - paragraph: ${JSON.stringify(`Ministère : ${pool.department?.name?.fr}`)}
              - listitem:
                - paragraph:
                  - text: ${JSON.stringify(`Échelle salariale : ${salaryRange}`.trim())}
                  - link "[1]":
                    - /url: /fr/jobs/closed/${pool.id}#footnote-1
              - listitem:
                - paragraph:
                  - text: "/Date limite : .+/"
                  - link "[2]":
                    - /url: /fr/jobs/closed/${pool.id}#footnote-2${positionDurationItem}${isPermanent ? indeterminateStaffingItem : ""}${isTemporary ? specifiedPeriodItems : ""}
              - listitem:
                - paragraph:
                  - text: ${JSON.stringify(`Objectif du processus : ${processIntent}`.trim())}
                  - link "[${processIntentFootnote}]":
                    - /url: /fr/jobs/closed/${pool.id}#footnote-${processIntentFootnote}${isForPoolCandidates ? "" : numberOfPositionsItem}
              - listitem:
                - paragraph:
                  - text: ${JSON.stringify(`Emplacements de bureaux : ${officeLocations.join(". ")}`.trim())}
                  - link "[${officeLocationFootnote}]":
                    - /url: /fr/jobs/closed/${pool.id}#footnote-${officeLocationFootnote}${isForPoolCandidates ? "" : officePresenceItem}
              - listitem:
                - paragraph:
                  - text: ${JSON.stringify(`Exigences relatives à la langue : ${pool.language?.label?.fr}`)}
                  - link "[${languageFootnote}]":
                    - /url: /fr/jobs/closed/${pool.id}#footnote-${languageFootnote}
              - listitem:
                - paragraph:
                  - text: ${JSON.stringify(`Cote de sécurité : ${pool.securityClearance?.label?.fr}`)}
                  - link "[${securityFootnote}]":
                    - /url: /fr/jobs/closed/${pool.id}#footnote-${securityFootnote}
              - listitem:
                - paragraph: ${JSON.stringify(`Numéro du processus de sélection : ${pool.processNumber ?? ""}`.trim())}
          `,
        }[locale],
      );
    });

    await test.step("Minimum education", async () => {
      await expect(this.locators[FIELD.ARCHIVE]).toMatchAriaSnapshot(
        {
          en: `
            - heading "Minimum education" [level=2]
            - paragraph:
              - text: This role requires a minimum amount of experience or a relevant degree. All applicants must meet one of the criteria outlined in this section in order to be considered. If you meet more than one of the options provided, you'll be able to specify which option you feel best represents your experience. You can learn more about education and equivalency by visiting the
              - link "Government of Canada's qualification standard":
                - /url: https://www.canada.ca/en/treasury-board-secretariat/services/staffing/qualification-standards/core.html
              - text: .
          `,
          fr: `
            - heading "Niveau d'études minimal" [level=2]
            - paragraph:
              - text: Ce rôle exige un minimum d’expérience ou un diplôme pertinent. Tous les candidats doivent respecter l’un des critères énumérés dans la présente section afin qu’on en tienne compte. Si vous respectez plus d’une des options fournies, vous pourrez préciser quelle option représente le mieux votre expérience, selon vous. Vous pouvez en apprendre davantage sur la scolarité et les équivalences en visitant
              - link "la norme du gouvernement du Canada sur les qualifications":
                - /url: https://www.canada.ca/fr/secretariat-conseil-tresor/services/dotation/normes-qualification/centrale.html
              - text: .
          `,
        }[locale],
      );
    });

    await test.step("Applied work experience", async () => {
      await expect(this.locators[FIELD.ARCHIVE]).toMatchAriaSnapshot(
        {
          en: `
            - heading "Applied work experience" [level=3]
            - paragraph: "Combined experience in computer science, information technology, information management or another specialty relevant to this advertisement, including any of the following:"
            - list:
              - listitem:
                - paragraph: On-the-job learning
              - listitem:
                - paragraph: Non-conventional training
              - listitem:
                - paragraph: Formal education
              - listitem:
                - paragraph: Other related experience (e.g. personal, community, family)
            - text: or
          `,
          fr: `
            - heading "Expérience professionnelle appliquée" [level=3]
            - paragraph: "Expérience combinée en sciences informatiques, en sciences, en technologie de l’information, en gestion de l’information ou toute autre spécialité pertinente au présent concours, y compris n’importe quelle des expériences suivantes :"
            - list:
              - listitem:
                - paragraph: Apprentissage en cours d’emploi
              - listitem:
                - paragraph: Formation non classique
              - listitem:
                - paragraph: Scolarité
              - listitem:
                - paragraph: Autre expérience connexe (p. ex., personnelle, communautaire, familiale).
            - text: ou
          `,
        }[locale],
      );
    });

    await test.step("2-year post-secondary", async () => {
      await expect(this.locators[FIELD.ARCHIVE]).toMatchAriaSnapshot(
        {
          en: `
            - heading "2-year post-secondary" [level=3]
            - paragraph:
              - text: Graduation from a program of 2 years or more offered by a
              - link "recognized post-secondary institution":
                - /url: https://www.canada.ca/en/treasury-board-secretariat/services/staffing/qualification-standards/core.html#rpsi
              - text: . The program must have a specialization in computer science, information technology, information management or another specialty relevant to this advertisement.
          `,
          fr: `
            - heading "Deux années d'études postsecondaires" [level=3]
            - paragraph:
              - text: Obtention d’un diplôme d’un programme de deux ans ou plus offert par
              - link "une institution postsecondaire reconnue":
                - /url: https://www.canada.ca/fr/secretariat-conseil-tresor/services/dotation/normes-qualification/centrale.html#eepr
              - text: . Le programme doit compter une spécialisation en sciences informatiques, en technologie de l’information, en gestion de l’information ou dans un autre domaine spécialisé pertinent à la présente publication.
          `,
        }[locale],
      );
    });

    await test.step("Skill requirements", async () => {
      await expect(this.locators[FIELD.ARCHIVE]).toMatchAriaSnapshot(
        {
          en: `
            - heading "Skill requirements" [level=2]
            - paragraph: In order to apply for this job you will need to be able to demonstrate that you have all the skills marked "Required". If you have any of the "Optional" skills you are encouraged to include them because it will increase your chances of a job placement. To make the application process shorter, information is only collected on specific skills during the application stage. These are each identified under the skill name using "Assessed during initial application". Additional assessments will follow later if your application is successful. These additional assessments may be conducted on any of the required or optional skills.
          `,
          fr: `
            - heading "Exigences en matière de compétences" [level=2]
            - paragraph: Pour postuler à cet emploi, vous devrez être en mesure de démontrer que vous possédez toutes les compétences marquées « Requise ». Si vous possédez l'une des compétences « Facultative » nous vous recommandons de l'inclure, car elle augmentera vos chances de trouver un emploi. Afin d’écourter le processus de demande, l’information n’est recueillie que sur certaines compétences particulières à l’étape de la demande. Celles-ci sont identifiées individuellement sous le nom de la compétence en se servant de la mention « Évaluée lors de la demande initiale ». D’autres évaluations suivront plus tard au cours de votre processus de demande si elle s’avère réussie. Ces évaluations supplémentaires peuvent être menées sur toutes les compétences obligatoires ou facultatives.
          `,
        }[locale],
      );
      await expect(this.locators[FIELD.ARCHIVE].getByRole("term")).toHaveCount(
        pool.poolSkills?.length ?? 0,
      );
    });

    await test.step("Understanding skill levels", async () => {
      await expect(this.locators[FIELD.ARCHIVE]).toMatchAriaSnapshot(
        {
          en: `
            - heading "Understanding skill levels" [level=3]
            - paragraph: Skills are divided into technical and behavioural types, and each type has a unique 4 level scale.
            - heading "Behavioural skill levels" [level=4]
            - paragraph: "Behavioural skills refer to the key interpersonal and personal attributes that are necessary for specific jobs across the organization. These competencies generally refer to the way a person acts, communicates and interacts with others. They consist of the following levels:"
            - list:
              - listitem:
                - paragraph: "In early development: Demonstrated, but consistency varies significantly by audience and circumstance. Intermittently demonstrated in daily situations and inconsistently demonstrated with certain audiences or under conditions of stress or in moderately challenging situations. Potential is there, but there is learning to be done."
              - listitem:
                - paragraph: "Moderately developed: Frequently demonstrated as well-developed in most daily situations with most audiences, and intermittently demonstrated under conditions of stress and in moderately challenging situations."
              - listitem:
                - paragraph: "Strongly developed: Consistently demonstrated as well-developed in daily conditions with all audiences, frequently demonstrated in situations of stress and in moderately challenging situations with most audiences, and intermittently demonstrated under conditions of significant stress and in challenging situations."
              - listitem:
                - paragraph: "Deep-level mastery: Consistently demonstrated as well-developed with all audiences, even under conditions of significant stress and in challenging situations. Behaviour is adapted and nuanced to the situation without drifting away from its core value."
            - heading "Technical skill levels" [level=4]
            - paragraph: "Technical skills refer to the technical knowledge and abilities that are relevant to specific jobs or roles across the organization. Technical skills are usually acquired through specific learning or work experience in applying the knowledge and skill. They consist of the following levels:"
            - list:
              - listitem:
                - paragraph: "Entry-level: Demonstrated ability to consistently deliver on tasks of low complexity under minimal supervision and tasks of moderate complexity under strong supervision or with direct mentoring. Usually associated with junior or entry-level roles."
              - listitem:
                - paragraph: "Intermediate: Demonstrated ability to consistently deliver on tasks of low to moderate complexity under minimal supervision and tasks of higher-level complexity under moderate supervision and mentoring. Usually associated with intermediate roles."
              - listitem:
                - paragraph: "Advanced: Demonstrated ability to scope, undertake, and deliver on tasks of moderate to high complexity under minimal levels of supervision. Demonstrated ability to mentor others in lower levels of skill development, either through direct supervision or by setting examples and providing explanations. Usually associated with senior technical advisor or entry-level supervisory roles."
              - listitem:
                - paragraph: "Lead: Demonstrated ability to identify, scope, undertake, and deliver on tasks of significant complexity with wide areas of impact, even in challenging circumstances. Demonstrated ability to lead the development of tasks, and potentially teams, for the organization in this area. Usually associated with manager or technical lead roles."
          `,
          fr: `
            - heading "Comprendre les niveaux de compétence" [level=3]
            - paragraph: Les compétences sont divisées en types techniques et comportementaux, et chaque type possède une échelle unique à 4 niveaux.
            - heading "Niveaux de compétence comportementale" [level=4]
            - paragraph: "Par compétences comportementales, on entend les attributs interpersonnels et personnels clés qui sont nécessaires pour certains emplois au sein de l'organisation. Ces compétences ont habituellement trait à la manière dont une personne agit, communique et interagit avec les autres. Elles comprennent les niveaux suivants :"
            - list:
              - listitem:
                - paragraph: "À un stade initial de développement : Démontrée, mais la constance varie considérablement selon le public et les circonstances. Démontrée par intermittence dans des situations quotidiennes et démontrée de façon inconstante auprès de certains publics ou dans des conditions de stress ou dans des situations modérément difficiles. Le potentiel est là, mais il reste encore beaucoup à apprendre."
              - listitem:
                - paragraph: "Modérément développée : Souvent démontrée comme étant bien développée dans la plupart des situations quotidiennes auprès de la plupart des publics, et démontrée par intermittence dans des conditions de stress et dans des situations modérément difficiles."
              - listitem:
                - paragraph: "Fortement développée : Constamment démontrée comme étant bien développée dans des conditions quotidiennes auprès de tous les publics, fréquemment démontrée dans des situations de stress et dans des situations modérément difficiles auprès de la plupart des publics, et démontrée par intermittence dans des conditions de stress important et dans des situations difficiles."
              - listitem:
                - paragraph: "Maîtrise approfondie : Constamment démontrée comme étant bien développée auprès de tous les publics, même dans des conditions de stress important et dans des situations difficiles. Le comportement est nuancé et adapté à la situation sans s’éloigner de sa valeur fondamentale."
            - heading "Niveaux de compétence technique" [level=4]
            - paragraph: "Par compétences techniques, on entend les connaissances et les aptitudes techniques qui sont pertinentes pour des emplois ou des rôles particuliers au sein de l'organisation. Les compétences techniques sont en général acquises par le biais d'un apprentissage spécifique ou d'une expérience professionnelle dans l'application des connaissances et des compétences. Elles comprennent les niveaux suivants :"
            - list:
              - listitem:
                - paragraph: "Niveau d’entrée : Capacité démontrée à accomplir de façon constante des tâches de faible complexité sous une supervision minimale et des tâches de complexité modérée sous une forte supervision ou un mentorat direct. Généralement associée à des postes juniors ou de niveau d’entrée."
              - listitem:
                - paragraph: "Intermédiaire : Capacité démontrée à accomplir de façon constante des tâches de complexité faible à modérée sous une supervision minimale et des tâches de complexité plus élevée sous une supervision et un mentorat modérés. Généralement associée à des postes intermédiaires."
              - listitem:
                - paragraph: "Avancé : Capacité démontrée à définir, entreprendre et exécuter des tâches de complexité modérée à élevée sous des niveaux de supervision minimaux. Capacité démontrée à encadrer d’autres personnes à des niveaux inférieurs de développement de compétences, soit par le biais d’une supervision directe, soit en donnant l’exemple et en fournissant des explications. Généralement associée à des postes de conseiller technique principal ou de supervision de niveau d’entrée."
              - listitem:
                - paragraph: "Principal : Capacité démontrée à déterminer, définir, entreprendre et exécuter des tâches d’une grande complexité avec de vastes domaines de répercussions, même dans des circonstances difficiles. Capacité démontrée à diriger le développement de tâches, et potentiellement d’équipes, pour l’organisation dans ce domaine. Généralement associée à des postes de gestionnaire ou de responsable technique."
          `,
        }[locale],
      );
    });

    for (const poolSkill of pool.poolSkills ?? []) {
      await test.step(`${poolSkill?.skill?.name?.[locale]}`, async () => {
        await expect(this.locators[FIELD.ARCHIVE]).toMatchAriaSnapshot(
          {
            en: `
              - term: ${JSON.stringify(`${poolSkill?.skill?.name?.en} (${poolSkill?.type?.value === PoolSkillType.Essential ? "Required" : "Optional"})`)}
              - definition:
                - paragraph: ${JSON.stringify(poolSkill ? this.skillLevelText(poolSkill, "en") : "")}
                - paragraph: ${JSON.stringify(poolSkill?.skill?.description?.en)}
            `,
            fr: `
              - term: ${JSON.stringify(`${poolSkill?.skill?.name?.fr} (${poolSkill?.type?.value === PoolSkillType.Essential ? "Requise" : "Facultative"})`)}
              - definition:
                - paragraph: ${JSON.stringify(poolSkill ? this.skillLevelText(poolSkill, "fr") : "")}
                - paragraph: ${JSON.stringify(poolSkill?.skill?.description?.fr)}
            `,
          }[locale],
        );
      });
    }

    await test.step("About this role", async () => {
      await expect(this.locators[FIELD.ARCHIVE]).toMatchAriaSnapshot(
        {
          en: `
            - heading "About this role" [level=2]
          `,
          fr: `
            - heading "Au sujet de ce rôle" [level=2]
          `,
        }[locale],
      );
    });

    await test.step("Your impact", async () => {
      await expect(this.locators[FIELD.ARCHIVE]).toMatchAriaSnapshot(
        {
          en: `
            - heading "Your impact" [level=3]
          `,
          fr: `
            - heading "Votre contribution" [level=3]
          `,
        }[locale],
      );
      await this.expectRichText(pool.yourImpact?.[locale]);
    });

    await test.step("Common tasks in this role", async () => {
      await expect(this.locators[FIELD.ARCHIVE]).toMatchAriaSnapshot(
        {
          en: `
            - heading "Common tasks in this role" [level=3]
          `,
          fr: `
            - heading "Tâches courantes dans ce poste" [level=3]
          `,
        }[locale],
      );
      await this.expectRichText(pool.keyTasks?.[locale]);
    });

    await test.step("About us", async () => {
      await expect(this.locators[FIELD.ARCHIVE]).toMatchAriaSnapshot(
        {
          en: `
            - heading "About us" [level=3]
          `,
          fr: `
            - heading "À propos de nous" [level=3]
          `,
        }[locale],
      );
      await this.expectRichText(pool.aboutUs?.[locale]);
    });

    await test.step("More information", async () => {
      await expect(this.locators[FIELD.ARCHIVE]).toMatchAriaSnapshot(
        {
          en: `
            - heading "More information" [level=2]
          `,
          fr: `
            - heading "Informations complémentaires" [level=2]
          `,
        }[locale],
      );
    });

    await test.step("Who can apply to this recruitment process?", async () => {
      await expect(this.locators[FIELD.ARCHIVE]).toMatchAriaSnapshot(
        {
          en: `
            - heading "Who can apply to this recruitment process?" [level=3]
          `,
          fr: `
            - heading "À qui s'adresse ce processus de recrutement?" [level=3]
          `,
        }[locale],
      );
    });

    await test.step("How are equity and inclusion considered in this recruitment process?", async () => {
      await expect(this.locators[FIELD.ARCHIVE]).toMatchAriaSnapshot(
        {
          en: `
            - heading "How are equity and inclusion considered in this recruitment process?" [level=3]
            - paragraph:
              - text: You can learn more about how our team uses employment equity information to shape equity and diversity in hiring by reading our
              - link "Inclusivity and equity statement":
                - /url: /inclusivity-equity
              - text: . We also provide an
              - link "Accessibility statement":
                - /url: /accessibility-statement
              - text: that outline how the platform considers and implements accessible best practices.
          `,
          fr: `
            - heading "De quelle façon l'équité et l'inclusion sont-elles prises en considération dans ce processus de recrutement?" [level=3]
            - paragraph:
              - text: Vous pouvez en apprendre davantage sur la façon dont notre équipe utilise les renseignements sur l’équité en matière d’emploi pour façonner l’équité et la diversité en matière d’embauche en lisant notre
              - link "déclaration sur l’inclusion et l’équité":
                - /url: /inclusivity-equity
              - text: . Nous fournissons également une
              - link "déclaration sur l’accessibilité":
                - /url: /accessibility-statement
              - text: qui décrit comment la plateforme prend en compte et met en œuvre les pratiques exemplaires en matière d’accessibilité.
          `,
        }[locale],
      );
    });

    await test.step("How early should I start my application?", async () => {
      await expect(this.locators[FIELD.ARCHIVE]).toMatchAriaSnapshot(
        {
          en: `
            - heading "How early should I start my application?" [level=3]
            - paragraph:
              - text: We recommend starting your application as early as possible. This way, you'll have time to contact us in case of any technical issues. If you don't have an account yet, you'll need to
              - link "register":
                - /url: /register-info
              - text: /to start your application\\. Expect to spend approximately \\d+ minutes signing up for the first time\\. First-time users report spending between 2 to 3 hours on average on their first application\\. The second time you apply, it should take significantly less time since we'll reuse most of your information\\. Return users spend on average between \\d+ minutes to 1 hour on each application\\. Applying early also allows hiring managers to review your application sooner\\. They can begin assessing your application as soon as you submit it, even if the deadline hasn't passed yet\\./
          `,
          fr: `
            - heading "Combien de temps à l'avance devrais-je commencer ma demande?" [level=3]
            - paragraph:
              - text: Nous vous recommandons de commencer votre demande le plus tôt possible. Ainsi, vous aurez le temps de communiquer avec nous en cas de problème technique. Si vous n'avez pas encore de compte, vous devrez
              - link "vous inscrire":
                - /url: /register-info
              - text: /pour commencer votre demande\\. Prévoyez environ \\d+ minutes si vous vous inscrivez pour la première fois\\. Les personnes présentant une demande pour une première fois indiquent y consacrer en moyenne entre deux et trois heures\\. Présenter votre deuxième demande devrait prendre beaucoup moins de temps puisque nous réutiliserons la plupart de vos renseignements\\. Chaque demande subséquente devrait vous prendre entre \\d+ minutes et 1 heure\\. En présentant votre demande tôt, les gestionnaires d’embauche peuvent également examiner votre demande plus rapidement\\. L’équipe pourra commencer à évaluer votre demande dès que vous la soumettez, même si la date limite n’est pas encore passée\\./
          `,
        }[locale],
      );
    });

    await test.step("What should I expect after I apply?", async () => {
      await this.expectRichText(pool.whatToExpect?.[locale]);
    });

    await test.step("What should I expect if I'm successful in the process?", async () => {
      await this.expectRichText(pool.whatToExpectAdmission?.[locale]);
    });

    await test.step("What should I do if I experience technical issues while applying?", async () => {
      await expect(this.locators[FIELD.ARCHIVE]).toMatchAriaSnapshot(
        {
          en: `
            - heading "What should I do if I experience technical issues while applying?" [level=3]
            - paragraph:
              - link "Contact our support team":
                - /url: /support
              - text: as soon as possible when you encounter a technical issue that could prevent you from applying. You can submit a ticket at any time to let us know about the difficulties you're experiencing. It's important to do this as soon as the issue arises so we can keep a record of when it happened, even if it's outside of business hours. We review tickets during business hours. If you report an issue late at night, right before a job advertisement deadline, expect a response within 2 business days. To avoid last-minute issues, we encourage you to submit your application as early as possible. If you submit your ticket after the application deadline has passed, we won't be able to assist you, and your application won't be accepted.
          `,
          fr: `
            - heading "Que dois-je faire si j’éprouve des problèmes techniques en remplissant ma demande?" [level=3]
            - paragraph:
              - link "Communiquez avec notre équipe de soutien":
                - /url: /support
              - text: dès que possible si vous rencontrez un problème technique qui pourrait vous empêcher de présenter votre demande. Vous pouvez soumettre un billet à tout moment pour nous aviser des difficultés que vous rencontrez. Il est important que vous agissiez dès qu’un problème survient afin que nous puissions consigner son heure exacte, même s'il se produit en dehors des heures normales de travail. Nous traitons les billets pendant les heures normales de travail. Si vous signalez un problème tard le soir, juste avant la date limite d’une annonce d’emploi, attendez vous à une réponse dans les deux jours ouvrables. Pour éviter les problèmes de dernière minute, nous vous encourageons à soumettre votre demande le plus tôt possible. Si vous soumettez un billet après la date limite de dépôt des demandes, nous ne serons pas en mesure de vous aider et votre demande ne sera pas acceptée.
          `,
        }[locale],
      );
    });

    await test.step("What should I do if I have trouble signing up or signing in?", async () => {
      await expect(this.locators[FIELD.ARCHIVE]).toMatchAriaSnapshot(
        {
          en: `
            - heading "What should I do if I have trouble signing up or signing in?" [level=3]
            - paragraph:
              - text: We’ve set up
              - link "a guide explaining how to create a CanadaLogin and set up two-step verification":
                - /url: /register-info
              - text: . We also have
              - link "instructions on how to sign in using CanadaLogin":
                - /url: /login-info
              - text: . If the issue persists,
              - link "contact the CanadaLogin team":
                - /url: https://login.canada.ca/en/users/contact-us/
              - text: .
          `,
          fr: `
            - heading "Que dois-je faire si j’ai de la difficulté à m’inscrire ou à ouvrir une session?" [level=3]
            - paragraph:
              - text: Nous avons préparé
              - link "un guide expliquant comment créer un identifiant ConnexionCanada et configurer la vérification en deux étapes":
                - /url: /register-info
              - text: . Des
              - link "instructions pour vous connecter avec ConnexionCanada":
                - /url: /login-info
              - text: sont également disponibles. Si le problème persiste, communiquez avec
              - link "l'équipe de ConnexionCanada":
                - /url: https://connexion.canada.ca/fr/utilisateurs/nous-contacter/
              - text: .
          `,
        }[locale],
      );
    });

    await test.step("Who can I contact with questions or accommodation needs?", async () => {
      await expect(this.locators[FIELD.ARCHIVE]).toMatchAriaSnapshot(
        {
          en: `
            - heading "Who can I contact with questions or accommodation needs?" [level=3]
            - paragraph:
              - text: For accommodation requests or questions about this process, please contact the recruitment team at
              - link "${pool.contactEmail}":
                - /url: mailto:${pool.contactEmail}
              - text: .
          `,
          fr: `
            - heading "Qui puis-je contacter si j'ai des questions ou des besoins en matière de mesures d'adaptation?" [level=3]
            - paragraph:
              - text: Si vous avez des demandes d'accommodements ou des questions relativement à ce processus, veuillez écrire à l'équipe de recrutement à l'adresse
              - link "${pool.contactEmail}":
                - /url: mailto:${pool.contactEmail}
              - text: .
          `,
        }[locale],
      );
    });

    await test.step("Footnotes", async () => {
      await expect(this.locators[FIELD.ARCHIVE]).toMatchAriaSnapshot(
        {
          en: `
            - heading "Footnotes" [level=2]
          `,
          fr: `
            - heading "Notes en bas de page" [level=2]
          `,
        }[locale],
      );
    });

    await test.step("Salary range", async () => {
      await expect(this.locators[FIELD.ARCHIVE]).toMatchAriaSnapshot(
        {
          en: `
            - heading "Salary range" [level=3]
            - paragraph:
              - text: The salary ranges for all federal public service positions are
              - link "shared publicly":
                - /url: https://www.canada.ca/en/treasury-board-secretariat/services/pay/rates-pay/rates-pay-public-service-employees.html
              - text: . The job advertisement shows the full range for this type of position.
            - paragraph: "Most new hires will start at the lowest salary in the applicable range. To start at a higher rate, the hiring manager will need to justify why a salary above the minimum is considered necessary to obtain a suitably qualified person. They’ll need to explain how the position meets 1 of 3 conditions:"
            - list:
              - listitem:
                - paragraph: There is a shortage of skilled workers in the field, based on local or regional labour market surveys from recognized institutions.
              - listitem:
                - paragraph: There are unusual difficulties in filling the role with qualified candidates, possibly because the minimum rate in the salary range isn’t competitive.
              - listitem:
                - paragraph: There is a need for a highly skilled or experienced employee who can immediately take on the full responsibilities of the position.
            - paragraph: Once you’re hired, you’ll move up a step in the salary range each year on the anniversary of your start date. This will continue until you reach the maximum rate. Once you’re at the highest step, your salary will change only if your collective agreement changes or if you take a new job at a higher level.
            - paragraph:
              - text: You can find the salary ranges and steps for most Government of Canada jobs in
              - link "the collective agreements":
                - /url: https://www.canada.ca/en/treasury-board-secretariat/topics/pay/collective-agreements.html
              - text: . For non-unionized positions, the salary range is available on the
              - link "Treasury Board of Canada Secretariat’s website":
                - /url: https://www.canada.ca/en/treasury-board-secretariat/services/pay/rates-pay/rates-pay-unrepresented-senior-excluded-employees.html
              - text: .
            - paragraph:
              - link "↩ Back to reference (Salary range)":
                - /url: /en/jobs/closed/${pool.id}#footnote-ref-1
          `,
          fr: `
            - heading "Échelle salariale" [level=3]
            - paragraph:
              - text: Les échelles salariales de tous les postes de la fonction publique fédérale sont
              - link "publiquement accessibles":
                - /url: https://www.canada.ca/fr/secretariat-conseil-tresor/services/remuneration/taux-remuneration/taux-remuneration-employes-fonction-publique.html
              - text: . Les annonces d’emploi indiquent l’échelle complète pour un poste donné.
            - paragraph: "La plupart des nouveaux membres du personnel commencent au premier échelon de l’échelle applicable. Pour commencer à un échelon plus élevé, le ou la gestionnaire d’embauche doit justifier pourquoi un salaire plus élevé que le premier échelon est jugé nécessaire pour recruter une personne ayant les compétences requises. Il ou elle devra expliquer comment le poste répond à l’une des trois conditions suivantes :"
            - list:
              - listitem:
                - paragraph: il y a une pénurie de travailleurs qualifiés dans ce domaine, selon des enquêtes locales ou régionales du marché du travail menées par des organisations reconnues;
              - listitem:
                - paragraph: nous rencontrons des difficultés exceptionnelles à pourvoir le poste avec des candidats qualifiés, possiblement parce que le premier échelon de l’échelle salariale n’est pas concurrentiel;
              - listitem:
                - paragraph: nous recherchons un employé hautement qualifié ou expérimenté qui peut assumer immédiatement toutes les responsabilités du poste.
            - paragraph: Après votre embauche, vous monterez d’un échelon dans l’échelle salariale chaque année, à la date anniversaire de votre entrée en fonction. Vous changerez d’échelon jusqu’à ce que vous atteigniez l’échelon maximal. Une fois que vous aurez atteint l’échelon le plus élevé, votre salaire ne changera que si votre convention collective change ou si vous acceptez un nouveau poste à un niveau supérieur.
            - paragraph:
              - text: Vous trouverez les échelles salariales et les échelons de la plupart des emplois du gouvernement du Canada dans
              - link "les conventions collectives":
                - /url: https://www.canada.ca/fr/secretariat-conseil-tresor/sujets/remuneration/conventions-collectives.html
              - text: . Pour les postes non syndiqués, les échelles salariales sont disponibles sur le
              - link "site Web du Secrétariat du Conseil du Trésor du Canada":
                - /url: https://www.canada.ca/fr/secretariat-conseil-tresor/services/remuneration/taux-remuneration/taux-remuneration-employes-non-representes-exclus-niveaux-superieurs.html
              - text: .
            - paragraph:
              - link "↩ Retour à l'appel de note (Échelle salariale)":
                - /url: /fr/jobs/closed/${pool.id}#footnote-ref-1
          `,
        }[locale],
      );
    });

    await test.step("About application deadlines", async () => {
      await expect(this.locators[FIELD.ARCHIVE]).toMatchAriaSnapshot(
        {
          en: `
            - heading "About application deadlines" [level=3]
            - paragraph: In order to provide an equitable opportunity for all Canadians to apply to a position, deadlines close at 11:59 PM Pacific Time on the date specified.
            - paragraph: "/For this opportunity, applications must be submitted no later than: .+/"
            - paragraph:
              - text: Have questions?
              - link "Get in touch":
                - /url: /support
              - text: .
            - paragraph:
              - link "↩ Back to reference (About application deadlines)":
                - /url: /en/jobs/closed/${pool.id}#footnote-ref-2
          `,
          fr: `
            - heading "Au sujet des dates limites des demandes" [level=3]
            - paragraph: Afin d’offrir une possibilité équitable afin que tous les Canadiens et toutes les Canadiennes puissant postuler ce poste, la date limite aura lieu à 23:59 heure du Pacifique, à la date précisée.
            - paragraph: "/Pour cette possibilité, les demandes doivent être soumises au plus tard, le : .+/"
            - paragraph:
              - text: Vous avez des questions?
              - link "Contactez-nous":
                - /url: /support
              - text: .
            - paragraph:
              - link "↩ Retour à l'appel de note (Au sujet des dates limites des demandes)":
                - /url: /fr/jobs/closed/${pool.id}#footnote-ref-2
          `,
        }[locale],
      );
    });

    await test.step("Language requirements and second language proficiency", async () => {
      await expect(this.locators[FIELD.ARCHIVE]).toMatchAriaSnapshot(
        {
          en: `
            - heading "Language requirements and second language proficiency" [level=3]
            - heading "Language requirements on GC Digital Talent" [level=4]
            - paragraph: "These are the language profiles that you can find on GC Digital Talent:"
            - list:
              - listitem:
                - paragraph: English essential This position requires a working ability in English. The hiring manager is responsible for determining if you meet this language requirement.
              - listitem:
                - paragraph: French essential This position requires a working ability in French. The hiring manager is responsible for determining if you meet this language requirement.
              - listitem:
                - paragraph: Bilingual intermediate (B B B) This position requires that you are bilingual and pass a second language evaluation. The following section on Bilingual positions explains in detail.
              - listitem:
                - paragraph: Bilingual advanced (C B C) This position requires that you are bilingual and pass a second language evaluation. The following section on Bilingual positions explains in detail.
              - listitem:
                - paragraph: Bilingual advanced (C B C) This position requires that you are bilingual and pass a second language evaluation. The following section on Bilingual positions explains in detail.
              - listitem:
                - paragraph: Various (English or French) Multiple positions are expected to be staffed through this process. You may apply to this process if you meet any of the previous language profiles.
              - listitem:
                - paragraph: Various (Bilingual) Multiple positions are expected to be staffed through this process. You may apply to this process if you meet either the Bilingual intermediate (B B B) or the Bilingual advanced (C B C) language profiles.
            - heading "Bilingual positions" [level=4]
            - paragraph: You do not need to have your second language proficiency levels before applying for a bilingual position. You will be sent for testing as part of the hiring process.
            - paragraph: If you are applying for a bilingual position, you must pass the language tests before you can be hired. If the position is bilingual, the manager cannot hire someone who does not meet the second language proficiency levels, no matter what other qualifications the candidate may have or how well they perform in the job competition. If you are interested in a bilingual job but are not bilingual, you are strongly encouraged to apply to other opportunities on the platform that meet your language abilities.
            - paragraph:
              - text: Try out the
              - link "self-assessment":
                - /url: https://www.canada.ca/en/public-service-commission/services/second-language-testing-public-service/self-assessment-tests.html
              - text: tests to get a sense of your current level.
            - heading "Second language proficiency" [level=4]
            - paragraph: "The Government of Canada uses letter codes to describe second language proficiency. There are three proficiency levels for general qualifications:"
            - list:
              - listitem:
                - paragraph: "\\"A\\" is the lowest level of bilingual ability and indicates a beginner level."
              - listitem:
                - paragraph: "\\"B\\" indicates an intermediate level."
              - listitem:
                - paragraph: "\\"C\\" is the highest and indicates an advanced level."
            - paragraph: "Second language proficiency is also determined for three related skills:"
            - list:
              - listitem:
                - paragraph: Reading (or Written Comprehension)
              - listitem:
                - paragraph: Writing (or Written Expression)
              - listitem:
                - paragraph: Speaking (or Oral Proficiency)
            - paragraph: Language requirements for bilingual positions are summarized using one of the letter codes for each of the skills. The first letter refers to the required level for Reading, the second Writing and the third Speaking.
            - paragraph: In practice, most bilingual positions are either B B B (intermediate) or C B C (advanced).
            - paragraph: "The Public Service Commission (PSC) is responsible for all second language evaluations for Government of Canada employment opportunities. You can read more about this topic on the PSC's website:"
            - list:
              - listitem:
                - paragraph:
                  - link "Qualification Standards in Relation to Official Languages":
                    - /url: https://www.canada.ca/en/treasury-board-secretariat/services/staffing/qualification-standards/relation-official-languages.html
              - listitem:
                - paragraph:
                  - link "Language requirements for candidates":
                    - /url: https://www.canada.ca/en/public-service-commission/jobs/services/gc-jobs/language-requirements-candidates.html
              - listitem:
                - paragraph:
                  - link "Second language evaluation in the federal public service":
                    - /url: https://www.canada.ca/en/public-service-commission/services/second-language-testing-public-service.html
              - listitem:
                - paragraph:
                  - link "Assessment of official languages in the appointment process":
                    - /url: https://www.canada.ca/en/public-service-commission/services/appointment-framework/guides-tools-appointment-framework/assessment-official-languages-appointment-process.html
            - paragraph:
              - link "↩ Back to reference (Language requirements and second language proficiency)":
                - /url: /en/jobs/closed/${pool.id}#footnote-ref-${languageFootnote}
          `,
          fr: `
            - heading "Exigences linguistiques et compétences en langue seconde" [level=3]
            - heading "Exigences linguistiques sur la plateforme Talents numériques du GC" [level=4]
            - paragraph: "Voici les profils linguistiques que vous pouvez trouver sur la plateforme Talents numériques du GC :"
            - list:
              - listitem:
                - paragraph: Anglais essentiel Ce poste requiert de pouvoir travailler en anglais. Il incombe au gestionnaire de l’embauche de déterminer si vous répondez à cette exigence linguistique.
              - listitem:
                - paragraph: Français essentiel Ce poste requiert de pouvoir travailler en français. Il incombe au gestionnaire de l’embauche de déterminer si vous répondez à cette exigence linguistique.
              - listitem:
                - paragraph: Bilingue intermédiaire (B B B) Ce poste exige le bilinguisme et une évaluation en langue seconde. On approfondit ces sujets dans la section suivante sur les postes bilingues.
              - listitem:
                - paragraph: Bilingue avancé (C B C) Ce poste exige le bilinguisme et une évaluation en langue seconde. On approfondit ces sujets dans la section suivante sur les postes bilingues.
              - listitem:
                - paragraph: Bilingue avancé (C B C) Ce poste exige le bilinguisme et une évaluation en langue seconde. On approfondit ces sujets dans la section suivante sur les postes bilingues.
              - listitem:
                - paragraph: Divers (anglais ou français) Plusieurs postes devraient être dotés dans le cadre de ce processus. Vous pouvez vous inscrire à ce processus si vous répondez à l’un des profils linguistiques précédents.
              - listitem:
                - paragraph: Divers (bilingues) Plusieurs postes devraient être pourvus dans le cadre de ce processus. Vous pouvez poser votre candidature à ce processus si vous répondez au profil linguistique bilingue intermédiaire (B B B) ou bilingue avancé (C B C).
            - heading "Postes bilingues" [level=4]
            - paragraph: Il n’est pas nécessaire d’avoir atteint le niveau de compétences en langue seconde avant de poser sa candidature à un poste bilingue. On vous demandera de passer un test dans le cadre de la procédure d’embauche.
            - paragraph: Si vous posez votre candidature à un poste bilingue, vous devez réussir les tests linguistiques avant l’embauche. Si le poste est bilingue, le gestionnaire ne peut pas embaucher une personne qui ne possède pas les compétences requises de la langue seconde, quelles que soient les autres qualifications de la personne candidate ou son rendement au concours. Si un emploi bilingue vous intéresse, mais que vous n’êtes pas bilingue, nous vous encourageons vivement à poser votre candidature à d’autres offres d’emploi sur la plateforme correspondant à vos compétences linguistiques.
            - paragraph:
              - text: Essayez les tests
              - link "d’auto-évaluation":
                - /url: https://www.canada.ca/fr/commission-fonction-publique/services/evaluation-langue-seconde/tests-autoevaluation.html
              - text: pour vous faire une idée de votre niveau actuel.
            - heading "Connaissance de l’autre langue officielle" [level=4]
            - paragraph: "Le gouvernement du Canada utilise des codes alphabétiques pour décrire les compétences en langue seconde. On compte trois niveaux de compétence pour les qualifications générales :"
            - list:
              - listitem:
                - paragraph: Le niveau « A » est le niveau le moins élevé en matière de bilinguisme et indique un niveau débutant.
              - listitem:
                - paragraph: « B » indique un niveau intermédiaire.
              - listitem:
                - paragraph: « C » est le niveau le plus élevé et il s’agit d’un niveau avancé.
            - paragraph: "Les compétences en langue seconde sont également déterminées pour les compétences connexes :"
            - list:
              - listitem:
                - paragraph: Lecture (ou compréhension écrite)
              - listitem:
                - paragraph: Rédaction (ou expression écrite)
              - listitem:
                - paragraph: Expression orale (ou compétence orale)
            - paragraph: Les exigences linguistiques des postes bilingues sont résumées au moyen de l’une des lettres pour chacune des compétences. La première lettre renvoie au niveau requis pour la Lecture, la deuxième pour l’écriture et la troisième pour l’expression orale.
            - paragraph: Dans la pratique, la plupart des postes bilingues sont soit de niveau intermédiaire (B B B), soit avancé (C B C).
            - paragraph: "La Commission de la fonction publique (CFP) est responsable de l’ensemble des évaluations en langue seconde pour les offres d’emploi du gouvernement du Canada. Vous pouvez en savoir plus sur ce sujet sur le site Web de la CFP :"
            - list:
              - listitem:
                - paragraph:
                  - link "Normes de qualification en matière de langues officielles":
                    - /url: https://www.canada.ca/fr/secretariat-conseil-tresor/services/dotation/normes-qualification/relatives-langues-officielles.html
              - listitem:
                - paragraph:
                  - link "Exigences linguistiques pour les personnes candidates":
                    - /url: https://www.canada.ca/fr/commission-fonction-publique/emplois/services/emplois-gc/exigences-linguistiques.html
              - listitem:
                - paragraph:
                  - link "L’évaluation de la langue seconde dans la fonction publique fédérale":
                    - /url: https://www.canada.ca/fr/commission-fonction-publique/services/evaluation-langue-seconde.html
              - listitem:
                - paragraph:
                  - link "Évaluation des langues officielles dans le processus de nomination":
                    - /url: https://www.canada.ca/fr/commission-fonction-publique/services/cadre-nomination/guides-outils/evaluation-langues-officielles-cadre-dun-processus-nomination.html
            - paragraph:
              - link "↩ Retour à l'appel de note (Exigences linguistiques et compétences en langue seconde)":
                - /url: /fr/jobs/closed/${pool.id}#footnote-ref-${languageFootnote}
          `,
        }[locale],
      );
    });

    await test.step("Security clearance", async () => {
      await expect(this.locators[FIELD.ARCHIVE]).toMatchAriaSnapshot(
        {
          en: `
            - heading "Security clearance" [level=3]
            - paragraph: You don't need to have an existing security status or clearance to apply for positions listed on GC Digital Talent. You'll undergo security screening during the hiring process, usually after all other assessments are complete.
            - paragraph: The time it takes to complete security screening can vary from a few days to several months. Higher levels of security screening and more complex cases tend to take longer.
            - heading "Levels of security screening" [level=4]
            - paragraph: "The required level of security screening depends on the job and is determined by the sensitivity of the information you'll handle and the location of your office. There are three levels of security screening, each with an enhanced option:"
            - list:
              - listitem:
                - paragraph: reliability status
              - listitem:
                - paragraph: secret security clearance
              - listitem:
                - paragraph: top secret security clearance
            - heading "Obtaining your security status or clearance" [level=4]
            - paragraph:
              - text: As part of a background check, you'll need to provide certain personal information by filling out sections of the
              - link "Security Screening Application and Consent Form":
                - /url: https://www.canada.ca/en/treasury-board-secretariat/corporate/forms/security-screening-application-consent-form.html
              - text: .
            - paragraph: Among the security screening activities, all levels require individuals to undergo a financial inquiry (credit check) and a criminal records check (fingerprinting).
            - paragraph: Reliability status and secret clearance are valid for up to 10 years, while top secret clearance is valid for up to 5 years.
            - heading "More information" [level=4]
            - paragraph:
              - text: Learn more about
              - link "security screening":
                - /url: https://www.canada.ca/en/government/publicservice/workforce/staffing/security-screening.html
              - text: or have a look at the
              - link "Directive on Security Screening":
                - /url: https://www.tbs-sct.canada.ca/pol/doc-eng.aspx?id=32805
              - text: .
            - paragraph:
              - link "↩ Back to reference (Security clearance)":
                - /url: /en/jobs/closed/${pool.id}#footnote-ref-${securityFootnote}
          `,
          fr: `
            - heading "Cote de sécurité" [level=3]
            - paragraph: Vous n’avez pas à posséder une cote ou une autorisation de sécurité pour postuler aux offres d’emploi publiées sur Talents numériques du GC. Toutefois, vous devrez vous soumettre à une enquête de sécurité au cours du processus d’embauche, généralement, une fois toutes les autres évaluations effectuées.
            - paragraph: Le processus d’enquête de sécurité peut prendre de quelques jours à plusieurs mois. Plus le niveau de filtrage est élevé et plus le dossier est complexe, plus le processus est long.
            - heading "Niveaux de filtrage de sécurité" [level=4]
            - paragraph: "Le niveau de filtrage de sécurité exigé varie selon le poste, la sensibilité des renseignements que vous traiterez ainsi que l'endroit où vous travaillerez. Trois niveaux de filtrage de sécurité ont été établis. Chacun d’eux comporte une option améliorée :"
            - list:
              - listitem:
                - paragraph: Cote de fiabilité
              - listitem:
                - paragraph: Autorisation de sécurité de niveau secret
              - listitem:
                - paragraph: Autorisation de sécurité de niveau très secret
            - heading "Obtention de votre cote ou de votre autorisation de sécurité" [level=4]
            - paragraph:
              - text: Aux fins de la vérification de vos antécédents, vous devrez fournir des renseignements personnels dans certaines sections du
              - link "Formulaire de consentement et de demande de filtrage de sécurité":
                - /url: https://www.canada.ca/fr/secretariat-conseil-tresor/organisation/formulaires/formulaire-consentement-demande-filtrage-securite.html
              - text: .
            - paragraph: Tout processus de filtrage de sécurité requiert une enquête financière (vérification du dossier de crédit) et une vérification du casier judiciaire (prise d'empreintes).
            - paragraph: La cote de fiabilité et l'autorisation de sécurité de niveau secret sont valides pour une période maximale de 10 ans, et l'autorisation de sécurité de niveau très secret est valide pour une période maximale de cinq ans.
            - heading "Renseignements supplémentaires" [level=4]
            - paragraph:
              - text: Apprenez-en davantage sur le
              - link "filtrage de sécurité":
                - /url: https://www.canada.ca/fr/gouvernement/fonctionpublique/effectif/dotation/filtrage-de-securite.html
              - text: ou consultez la
              - link "Directive sur le filtrage de sécurité":
                - /url: https://www.tbs-sct.canada.ca/pol/doc-fra.aspx?id=32805
              - text: .
            - paragraph:
              - link "↩ Retour à l'appel de note (Cote de sécurité)":
                - /url: /fr/jobs/closed/${pool.id}#footnote-ref-${securityFootnote}
          `,
        }[locale],
      );
    });
  }
}
export default JobPosterPage;
