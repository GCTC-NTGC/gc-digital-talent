# GitHub outage fallback

If GitHub is down, Azure DevOps can't fetch our code, so we can't build anything new. The site keeps running and we can still redeploy an existing build, but an urgent fix would be stuck.

To cover that, every merge to `main` and every release tag is copied to the `gc-digital-talent-fallback` repo in Azure Repos, and a fallback pipeline can build a patch of what's in prod from it, by hand.

## TL;DR

1. The site keeps running. You only need this if a fix can't wait until GitHub is back.
2. Make the fix on a branch off the prod release tag in the **gc-digital-talent-fallback** repo in Azure Repos.
3. Build it with the **gc-digital-talent-fallback** pipeline, **Fallback build** on.
4. Deploy it with the **gc-digital-talent-fallback-release** release.
5. When GitHub is back, push the branch to GitHub, tag the patch release and PR the fix into `main`.

## During an outage

### What still works without GitHub

- The site, in every environment. Nothing we run in Azure needs GitHub.
- Redeploying any **existing** build from the normal release. If the fix is a rollback, do that and stop here.
- The **gc-digital-talent-fallback** repo, which has `main` and every tag as of the last merge to GitHub.

What doesn't work:

- The normal build pipeline and the mirror pipeline. They fail at checkout. That's expected, leave them.
- Anything that changes `composer.lock`. Composer packages come from a cache made by the last `main` build, which covers `main` and the last 3 release tags, so new or changed packages can't be installed.

### 1. Decide if you need this

- Check [githubstatus.com](https://www.githubstatus.com).
- If you can still push to GitHub and Azure DevOps can still check out code (only Actions or PRs are down, say), keep working as usual.
- If the fix can wait until GitHub is back, wait.
- Let the team know in Slack that you're doing an outage fix, so only one person makes changes in the fallback repo.

### 2. Find what's in prod

1. In Azure DevOps, open the normal release and find the release on the PROD stage.
2. Open its build and note the commit. The matching tag (`vX.Y.Z`) is on the fallback repo's **Tags** page.

The composer cache covers the last 3 release tags, so you can patch prod even if `main` has moved on. If prod is older than that, talk to the team before going further.

### 3. Make the fix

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

### 4. Build

1. Open **Pipelines → gc-digital-talent-fallback** and click **Run pipeline**.
2. Set:
   - **Branch:** `patch-vX.Y.Z`
   - **Build mode:** `default`
   - **Fallback build:** on
   - **Block GitHub on the agent:** off
   - **Composer cache source:** `main`
3. Wait for it to go green and publish a `gcDigitalTalent` artifact.

If it fails, see [Troubleshooting](#troubleshooting).

### 5. Deploy

1. Open **Releases → gc-digital-talent-fallback-release** and click **Create release**.
2. For the `gc-digital-talent-fallback` artifact, pick the build from step 4.
3. Click **Create** and open the release.
4. Deploy each stage in the same order and with the same checks as a normal release, starting with DEV.
5. Post in Slack what was deployed where, with the release link.

### 6. After GitHub is back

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

## How it works

There are three pipelines:

- **Mirror pipeline** ([`azure-pipelines-mirror.yml`](../infrastructure/azure-pipelines-mirror.yml), runs from GitHub on every merge to `main`): pushes GitHub's `main` and tags to the fallback repo. It publishes no artifacts. The push isn't forced, so it fails instead of overwriting anything committed there during an outage. Run from any other branch, it also pushes that branch to `verify/<branch>`.
- **Main build pipeline** ([`azure-pipelines.yml`](../infrastructure/azure-pipelines.yml), runs from GitHub on every merge to `main`): the normal build. It also publishes a `composer-cache` artifact, because composer downloads most packages from GitHub. The cache has the packages for `main` and the last 3 release tags, so we can patch what's in prod even when `main` has moved on.
- **Fallback pipeline** (`gc-digital-talent-fallback`, the same `azure-pipelines.yml` run from the fallback repo, by hand only): with **Fallback build** on, it downloads `composer-cache` and installs from it, so it never needs GitHub. Its artifact is deployed with `gc-digital-talent-fallback-release`, a clone of the normal release.

**Composer cache source** sets where the fallback build gets `composer-cache` from:

- `main` (default): the latest successful main build pipeline run on `main`. Use it in a real outage and for drills.
- `self`: the latest successful fallback pipeline run on the same branch, made by a run with **Fallback build** off. Use it to test changes to these pipelines before merge, when `main` builds don't have them yet.

```mermaid
flowchart LR
    gh["GitHub main + tags"] --> build["Main build pipeline"]
    gh --> mirror["Mirror pipeline"]
    build --> artifact["gcDigitalTalent"] --> release["Release"] --> app["App Service"]
    build --> cache["composer-cache"]
    mirror -- "push main + tags" --> fb[("gc-digital-talent-fallback<br>Azure Repos")]
    fb -. "outage, by hand" .-> fbbuild["Fallback pipeline"]
    cache -. "composer packages" .-> fbbuild
    fbbuild -.-> fbart["gcDigitalTalent"] -.-> fbrel["Fallback release"] -.-> app
```

Solid arrows run on their own after every merge. Dotted arrows are only used during an outage.

A fix that changes `composer.lock` can't be built during an outage, since the new packages aren't in the cache.

## One-time setup

1. Create an Azure Repos repo named `gc-digital-talent-fallback` in the same project. Uncheck **Add a README** so it starts empty.
2. In **Project settings → Repositories → gc-digital-talent-fallback → Security**, check `Talent Cloud Build Service` has **Contribute**, **Create branch** and **Create tag**. If the mirror push gets a 403, give them to `Project Collection Build Service` too. If you add branch policies to `main` on the fallback repo, also give it **Bypass policies when pushing**, or the mirror push is rejected.
3. Create the mirror pipeline from `infrastructure/azure-pipelines-mirror.yml` in GitHub. Leave its triggers as they are in the YAML. After the first run, check `main` is the fallback repo's default branch.
4. Create the fallback pipeline from `infrastructure/azure-pipelines.yml` in the **fallback repo**, on `main`.
   - Triggers: turn on **Override the YAML continuous integration trigger** and **Disable continuous integration**, otherwise it builds on every mirror push.
   - Variables: add `mainPipelineDefinitionId` set to the main build pipeline's definition ID (the `definitionId` in its URL).
5. Clone the release as `gc-digital-talent-fallback-release`.
   - Replace the artifact with the fallback pipeline using the **same source alias**, so the deploy tasks find the package.
   - Leave the continuous deployment trigger off.
   - Secret variables aren't copied by a clone, so fill them in again or link the same variable group.
   - When the real release changes, make the same change here.
6. Do a [drill](#drill).

## Drill

Run this every few months, and after any big change to the build.

1. Make a branch off the latest release tag in the fallback repo, and run the fallback pipeline on it with **Fallback build** and **Block GitHub on the agent** both checked, and **Composer cache source** `main`. This blocks GitHub on the build agent, like a real outage.
2. Deploy the artifact with `gc-digital-talent-fallback-release` to DEV, and check the site loads.

## Testing a change to these pipelines

Without merging to `main` first:

1. Run the mirror pipeline on your branch with **Run pipeline** (not **Rerun**, which reuses the old commit). It pushes your branch to `verify/<branch>` in the fallback repo, listed under the **All** tab on the Branches page.
2. The first time on a branch, run the fallback pipeline on `verify/<branch>` with **Fallback build** off and **Composer cache source** set to `self`. This publishes a composer cache for the next runs.
3. Run it again with **Fallback build** and **Block GitHub on the agent** on, and **Composer cache source** `self`.
4. Deploy that artifact with `gc-digital-talent-fallback-release` to DEV.

Leave **Build mode** on `default` for fallback builds. The cache only has the packages a default build needs.
