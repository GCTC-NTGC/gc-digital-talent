import { test, expect } from "~/fixtures";
import JobPosterPage from "~/fixtures/JobPoster";
import graphql from "~/utils/graphql";
import { getClosedPool } from "~/utils/pools";

test.describe("Job poster archive page", { tag: "@uat" }, () => {
  test("Job poster archive matches snapshot", async ({ appPage }) => {
    const adminCtx = await graphql.newContext(
      process.env.PLAYWRIGHT_COMMUNITY_ADMIN_SUB ?? "community@test.com",
    );
    const closedPool = await getClosedPool(adminCtx, {
      classificationGroup: "IT",
    });
    const jobPosterPage = new JobPosterPage(appPage.page);
    await jobPosterPage.goToArchived(closedPool.id);

    await test.step("Breadcrumbs, notice and title", async () => {
      await expect(jobPosterPage.locators.archive).toMatchAriaSnapshot(`
        - navigation "Breadcrumbs":
          - list:
            - listitem:
              - link "Home":
                - /url: /en
            - listitem:
              - link "Browse jobs":
                - /url: /en/jobs/closed
            - listitem:
              - 'link "Closed: ${closedPool.name?.en?.replaceAll("'", "''")}"':
                - /url: /en/jobs/closed/${closedPool.id}
        - paragraph: You’re viewing an archived version of this job opportunity. We're no longer accepting applications.
        - 'heading "${closedPool.classification?.groupAndLevel}: ${closedPool.name?.en?.replaceAll("'", "''")}" [level=1]'
      `);
    });

    await jobPosterPage.validateArchiveSections(closedPool);
  });

  test("Job poster archive matches snapshot (French)", async ({ appPage }) => {
    const adminCtx = await graphql.newContext(
      process.env.PLAYWRIGHT_COMMUNITY_ADMIN_SUB ?? "community@test.com",
    );
    const closedPool = await getClosedPool(adminCtx, {
      classificationGroup: "IT",
    });
    const jobPosterPage = new JobPosterPage(appPage.page);
    await jobPosterPage.goToArchived(closedPool.id, "fr");

    await test.step("Breadcrumbs, notice and title", async () => {
      await expect(jobPosterPage.locators.archive).toMatchAriaSnapshot(`
        - navigation "Fils d’Ariane":
          - list:
            - listitem:
              - link "Accueil":
                - /url: /fr
            - listitem:
              - link "Parcourir les possibilités d'emploi":
                - /url: /fr/jobs/closed
            - listitem:
              - 'link "Fermée : ${closedPool.name?.fr?.replaceAll("'", "''")}"':
                - /url: /fr/jobs/closed/${closedPool.id}
        - paragraph: Vous consultez une version archivée de cette offre d’emploi. Nous n’acceptons plus de candidatures.
        - 'heading "${closedPool.classification?.groupAndLevel} : ${closedPool.name?.fr?.replaceAll("'", "''")}" [level=1]'
      `);
    });

    await jobPosterPage.validateArchiveSections(closedPool, "fr");
  });
});
