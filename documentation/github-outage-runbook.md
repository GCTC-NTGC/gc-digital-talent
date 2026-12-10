# GitHub outage runbook

What to do when GitHub is down and a fix has to go out to prod. How the fallback is set up and tested is in [github-outage-fallback.md](./github-outage-fallback.md).

## TL;DR

1. The site keeps running. You only need this if a fix can't wait until GitHub is back.
2. Make the fix on a branch off the prod release tag in the **gc-digital-talent-fallback** repo in Azure Repos.
3. Build it with the **gc-digital-talent-fallback** pipeline, **Fallback build** on.
4. Deploy it with the **gc-digital-talent-fallback-release** release.
5. When GitHub is back, push the branch to GitHub, tag the patch release and PR the fix into `main`.

## What still works without GitHub

- The site, in every environment. Nothing we run in Azure needs GitHub.
- Redeploying any **existing** build from the normal release. If the fix is a rollback, do that and stop here.
- The **gc-digital-talent-fallback** repo, which has `main` and every tag as of the last merge to GitHub.

What doesn't work:

- The normal build pipeline and the mirror pipeline. They fail at checkout. That's expected, leave them.
- Anything that changes `composer.lock`. Composer packages come from a cache made by the last `main` build, which covers `main` and the last 3 release tags, so new or changed packages can't be installed.

## 1. Decide if you need this

- Check [githubstatus.com](https://www.githubstatus.com).
- If you can still push to GitHub and Azure DevOps can still check out code (only Actions or PRs are down, say), keep working as usual.
- If the fix can wait until GitHub is back, wait.
- Let the team know in Slack that you're doing an outage fix, so only one person makes changes in the fallback repo.

## 2. Find what's in prod

1. In Azure DevOps, open the normal release and find the release on the PROD stage.
2. Open its build and note the commit. The matching tag (`vX.Y.Z`) is on the fallback repo's **Tags** page.

The composer cache covers the last 3 release tags, so you can patch prod even if `main` has moved on. If prod is older than that, talk to the team before going further.

## 3. Make the fix

From your local clone:

```sh
git remote add fallback https://dev.azure.com/tbs-sct/Talent%20Cloud/_git/gc-digital-talent-fallback
git fetch fallback --tags
git switch -c patch-vX.Y.Z vX.Y.Z
# commit the fix
git push fallback patch-vX.Y.Z
```

Or make the change in the Azure Repos web editor on a new branch off the tag.

- Don't merge it into the fallback repo's `main`, so the mirror keeps working when GitHub is back.
- Put more fixes on the same branch if the outage goes on.
- Get someone to review it, with an Azure Repos PR against your branch or a look at the diff.

## 4. Build

1. Open **Pipelines → gc-digital-talent-fallback** and click **Run pipeline**.
2. Set:
   - **Branch:** `patch-vX.Y.Z`
   - **Build mode:** `default`
   - **Fallback build:** on
   - **Block GitHub on the agent:** off
   - **Composer cache source:** `main`
3. Wait for it to go green and publish a `gcDigitalTalent` artifact.

If it fails, see [Troubleshooting](#troubleshooting).

## 5. Deploy

1. Open **Releases → gc-digital-talent-fallback-release** and click **Create release**.
2. For the `gc-digital-talent-fallback` artifact, pick the build from step 4.
3. Click **Create** and open the release.
4. Deploy each stage in the same order and with the same checks as a normal release, starting with DEV.
5. Post in Slack what was deployed where, with the release link.

## 6. After GitHub is back

1. Push your branch to GitHub:

   ```sh
   git push origin patch-vX.Y.Z
   ```

2. Tag the patch release from that branch as usual, so GitHub has a record of what's in prod.
3. Open a PR to bring the fix into `main`.
4. Check the mirror pipeline goes green on the next merge to `main`.
5. Delete `patch-vX.Y.Z` from the fallback repo.

From here, normal builds and releases take over again.

## Troubleshooting

**Download composer cache: artifact not found**

- Check the fallback pipeline's `mainPipelineDefinitionId` variable is the normal build pipeline's ID.
- Check the latest green `main` run of the normal build pipeline has a `composer-cache` artifact.

**Build Backend fails trying to reach GitHub**

- A package isn't in the cache. Either the fix changed `composer.lock`, or the branch is based on a tag older than the last 3 releases.

**Can't push to the fallback repo (403)**

- You need **Contribute** on the repo. Ask an Azure DevOps project admin.

**Mirror pipeline red after the outage, on `main`**

Someone committed to the fallback repo's `main`. Once those fixes are in GitHub `main`, someone with force push rights on the fallback repo resets its `main` once:

```sh
git fetch origin main
git push --force fallback origin/main:refs/heads/main
```

**Mirror pipeline red after the outage, on a tag**

A tag was moved on GitHub, or made in the fallback repo during the outage. Replace it in the fallback repo with GitHub's:

```sh
git fetch --force origin tag <tag>
git push --force fallback refs/tags/<tag>:refs/tags/<tag>
```

## Drill

Every few months, and after any big build change. Steps are in [github-outage-fallback.md](./github-outage-fallback.md#drill).
