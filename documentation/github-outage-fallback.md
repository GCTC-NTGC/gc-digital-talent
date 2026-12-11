# GitHub outage fallback

Our builds pull code from GitHub. If GitHub is down, we can't build anything new. The site keeps running, and we can still redeploy an old build, but we can't ship a fix.

This fallback lets us ship a patch to prod while GitHub is down. It keeps a copy of our code in Azure Repos, and a separate pipeline can build from that copy without touching GitHub.

## TL;DR

Example: prod is on `v2.87.1`. `main` has a week of extra work. You need to ship `v2.87.2` with only `v2.87.1` plus a security fix.

1. Make a branch off `v2.87.1` in the **gc-digital-talent-fallback** repo.
2. Copy in the latest pipeline file.
3. Commit the fix, tag it `v2.87.2`, and push both to the fallback repo.
4. Build the branch with the **gc-digital-talent-fallback** pipeline, with **Fallback build** on.
5. Deploy it with **gc-digital-talent-fallback-release**.
6. When GitHub is back, push the branch and tag to GitHub, and cherry-pick the fix into `main`.

## During an outage

### What still works

- The site, in every environment. Nothing we run in Azure needs GitHub.
- Redeploying an old build from the normal release. If a rollback is enough, do that and stop here.
- The **gc-digital-talent-fallback** repo. It has `main` as of the last merge, and every release tag (patch tags too) as soon as it was pushed to GitHub.

### What doesn't work

- The normal build pipeline and the mirror pipeline. They fail because they can't reach GitHub. That's expected, leave them.
- Changes to `composer.lock`. Composer packages come from a saved cache, so new or upgraded packages can't be installed.

### Which releases you can patch

You pick the release by picking the tag you branch from in step 1.

- **The last 3 release tags** work. Their composer packages are in the cache. Today that's `v2.86.0`, `v2.87.0` and `v2.87.1`, and patch tags count too.
- **Older tags** probably won't build, because their packages may not be in the cache.

Prod is almost always on the newest or second-newest tag, so this covers it.

### Before you start

1. Check [githubstatus.com](https://www.githubstatus.com). If you can still push to GitHub and Azure DevOps can still pull from it (only Actions or PRs are down, say), use the normal patch process instead.
2. If the fix can wait until GitHub is back, wait.
3. Tell the team in Slack that you're doing an outage patch, so only one person works in the fallback repo.
4. Find the tag in prod. In the normal release, open the PROD stage's build and note its commit. Find the matching tag on the fallback repo's **Tags** page. The steps below use `v2.87.1`.

### 1. Start from the prod tag

```sh
git remote add fallback https://dev.azure.com/tbs-sct/Talent%20Cloud/_git/gc-digital-talent-fallback   # first time only
git fetch fallback --tags
git switch -c release/v2.87.2 v2.87.1
```

You now have exactly what's in prod. Nothing from `main` comes along.

### 2. Copy in the pipeline file

```sh
git checkout fallback/main -- infrastructure/azure-pipelines.yml
git commit -m "use fallback pipeline"
```

The pipeline uses the `azure-pipelines.yml` on the branch it builds. An older tag's copy may not have the fallback options yet. This file only controls how the build runs, it doesn't change the app.

### 3. Make the fix and tag it

```sh
# commit the fix, or cherry-pick it from fallback/main if it's already merged there
git tag -a v2.87.2 -m "v2.87.2"
git push fallback release/v2.87.2 v2.87.2
```

- Get someone to look at the diff before you build.
- Don't merge anything into the fallback repo's `main`. The mirror needs it to match GitHub.

### 4. Build

1. Open **Pipelines → gc-digital-talent-fallback** and click **Run pipeline**.
2. Set:
   - **Branch:** `release/v2.87.2`
   - **Build mode:** `default`
   - **Fallback build:** on
   - **Block GitHub on the agent:** off
   - **Composer cache source:** `main`
3. Wait for it to go green. It publishes a `gcDigitalTalent` artifact (the app) and a `composer-cache` artifact (not needed here).

If it fails, see [Troubleshooting](#troubleshooting).

### 5. Deploy

1. Open **Releases → gc-digital-talent-fallback-release** and click **Create release**.
2. Under **Artifacts** there's one row. It's named with the normal release's alias, not "fallback". In its **Version** dropdown, pick the build from step 4. If it isn't listed, type its build number in.
3. Click **Create** and open the release. Under **Artifacts**, check it shows branch `release/v2.87.2`.
4. Deploy each stage in the usual order, with the usual checks, starting with DEV.
5. Check the site footer shows `v2.87.2`.
6. Post in Slack what was deployed where, with the release link.

### 6. After GitHub is back

1. Push the same branch and tag to GitHub:

   ```sh
   git push origin release/v2.87.2 v2.87.2
   ```

   They point to the same commit as in the fallback repo, so the mirror stays green.

2. Create the GitHub release for `v2.87.2`.
3. Cherry-pick **only the fix commit** into a PR to `main`, unless it's already there. Leave out the "use fallback pipeline" commit.
4. Check the next mirror run is green.

From here, normal builds and releases take over again.

## Troubleshooting

**"Download composer cache" says the artifact wasn't found**

- Check the fallback pipeline's `mainPipelineDefinitionId` variable is the normal build pipeline's ID.
- Check the latest green `main` run of the normal build pipeline has a `composer-cache` artifact.

**"Build Backend" fails trying to reach GitHub**

- A composer package isn't in the cache. Either the fix changed `composer.lock`, or the branch is based on a tag older than the last 3.

**The "Fallback build" option is missing when you run the pipeline**

- The branch has an old `azure-pipelines.yml`. Do [step 2](#2-copy-in-the-pipeline-file).

**Can't push to the fallback repo (403)**

- You need **Contribute** on the repo. Ask an Azure DevOps project admin.

**Mirror pipeline is red after the outage, on `main`**

Someone committed to the fallback repo's `main`. Once those changes are in GitHub `main`, someone with force push rights on the fallback repo resets it once:

```sh
git fetch origin main
git push --force fallback origin/main:refs/heads/main
```

**Mirror pipeline is red after the outage, on a tag**

A tag was moved on GitHub, or a tag with the same name was made differently in the fallback repo. Replace it with GitHub's:

```sh
git fetch --force origin tag <tag>
git push --force fallback refs/tags/<tag>:refs/tags/<tag>
```

## How it works

There are three pipelines.

**Mirror pipeline** ([`azure-pipelines-mirror.yml`](../infrastructure/azure-pipelines-mirror.yml))

- Runs on its own after every merge to `main`, and every time a `v*` tag is pushed.
- Copies GitHub's `main` and all tags into the fallback repo, including patch tags that only exist on release branches.
- Never overwrites anything. If the fallback repo has something different, it fails instead.
- Publishes no artifacts.
- If you run it by hand on another branch, it also copies that branch to `verify/<branch>`, for testing.

**Main build pipeline** ([`azure-pipelines.yml`](../infrastructure/azure-pipelines.yml))

- The normal build, run on every merge to `main`.
- Also saves a `composer-cache` artifact. Composer downloads most PHP packages from GitHub, so the fallback build needs its own copy.
- The cache holds the packages for `main` and the last 3 release tags. That's how we can patch prod after `main` has moved on.

**Fallback pipeline** (`gc-digital-talent-fallback`)

- The same `azure-pipelines.yml`, but it pulls code from the fallback repo instead of GitHub.
- Only run by hand.
- With **Fallback build** on, it downloads `composer-cache` and installs from it, so it never contacts GitHub.
- It fetches full history and tags, so the site footer shows the right version.
- Its app artifact is deployed with `gc-digital-talent-fallback-release`, a copy of the normal release.

**Composer cache source** picks where the fallback build gets `composer-cache` from:

- `main` (default): the latest green main build. Use this in a real outage and for drills.
- `self`: the latest green fallback run on the same branch. Use this only to test changes to these pipelines before they're merged.

**Build mode** should stay on `default` for fallback builds. The cache doesn't have the dev-only packages.

```mermaid
flowchart LR
    gh["GitHub main + tags"] --> build["Main build pipeline"]
    gh --> mirror["Mirror pipeline"]
    build --> artifact["gcDigitalTalent"] --> release["Release"] --> app["App Service"]
    build --> cache["composer-cache"]
    mirror -- "copies main + tags" --> fb[("gc-digital-talent-fallback<br>Azure Repos")]
    fb -. "outage, by hand" .-> fbbuild["Fallback pipeline"]
    cache -. "composer packages" .-> fbbuild
    fbbuild -.-> fbart["gcDigitalTalent"] -.-> fbrel["Fallback release"] -.-> app
```

Solid arrows happen on their own. Dotted arrows are only used during an outage.

## One-time setup

1. Create an Azure Repos repo named `gc-digital-talent-fallback` in the same project. Uncheck **Add a README** so it starts empty.
2. In **Project settings → Repositories → gc-digital-talent-fallback → Security**, give `Talent Cloud Build Service` **Contribute**, **Create branch** and **Create tag**.
   - If the mirror push gets a 403, give the same to `Project Collection Build Service`.
   - If you add branch policies to `main` on the fallback repo, also give **Bypass policies when pushing**, or the mirror push is rejected.
3. Create the mirror pipeline from `infrastructure/azure-pipelines-mirror.yml` in GitHub. Leave its triggers as they are in the YAML. After the first run, check `main` is the fallback repo's default branch.
4. Create the fallback pipeline from `infrastructure/azure-pipelines.yml` in the **fallback repo**, on `main`.
   - **Triggers:** turn on **Override the YAML continuous integration trigger** and **Disable continuous integration**, or it builds on every mirror push.
   - **Variables:** add `mainPipelineDefinitionId`, set to the main build pipeline's ID (the `definitionId` in its URL).
5. Clone the normal release as `gc-digital-talent-fallback-release`.
   - Replace its artifact with the fallback pipeline, keeping the **same source alias**, so the deploy steps find the package.
   - Leave the continuous deployment trigger off.
   - A clone doesn't copy secret variables. Fill them in again, or link the same variable group.
   - Whenever the normal release changes, make the same change here.
6. Do a [drill](#drill).

## Drill

Do this every few months, and after any big change to the build. It's the outage steps with a test branch and GitHub blocked.

1. Do [steps 1 and 2](#1-start-from-the-prod-tag) with a branch called `drill/<date>` off the tag in prod. Skip the fix and the tag.
2. Build it as in [step 4](#4-build), but turn **Block GitHub on the agent** on. This blocks GitHub on the build machine, like a real outage.
3. Deploy it to DEV with `gc-digital-talent-fallback-release`. Check the site loads and the footer shows the prod tag.
4. Delete the `drill/<date>` branch from the fallback repo.

## Testing a change to these pipelines

Use this to test changes to the pipelines before merging. Until they're merged, the main build doesn't publish a cache with your changes, so the fallback pipeline makes its own.

1. **Copy your branch over.** Run the mirror pipeline on your branch with **Run pipeline** (not **Rerun**, which reuses the old commit). It copies your branch to `verify/<branch>` in the fallback repo. You'll find it under the **All** tab on the Branches page.
2. **Cache run.** Run the fallback pipeline on `verify/<branch>` with **Fallback build** off and **Composer cache source** `self`. Composer downloads from GitHub as usual, and the run saves a `composer-cache` for the next run. Redo this whenever `composer.lock` changes on your branch.
3. **Outage run.** Run it again with **Fallback build** on, **Block GitHub on the agent** on and **Composer cache source** `self`. It should go green without GitHub.
4. **Deploy.** Deploy the outage run to DEV with `gc-digital-talent-fallback-release`.

The footer shows the nearest tag on `main` (for example `v2.87.0`), not the prod patch tag, because your branch is based on `main`.
