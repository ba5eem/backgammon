# Deploy Backgammon from GitHub to Azure

Use **Azure Static Web Apps Free** for the site. GitHub Actions builds the Next.js pages and uploads `web/out`. Azure serves those files over HTTPS. The game and engine run in the browser, and saves stay in IndexedDB on each device. The workflow does not need a Node server, container, Azure Function, analytics service, or database. Azure lists 100 GB of monthly bandwidth per subscription on the Free plan. [Azure quotas](https://learn.microsoft.com/en-us/azure/static-web-apps/quotas)

## 1. Create the GitHub repository

Create an empty **private** GitHub repository named `backgammon`. Leave the README, license and .gitignore options unchecked because the project already has its own Git history. The repository can stay private while the Azure site is public. The root repository contains both the web code and the shared game modules, so push the whole repository.

## 2. Create the Azure site

In the Azure portal, search for **Static Web Apps** and select **Create**. Choose your subscription, a resource group, a name such as `matchroom-backgammon`, and the **Free** plan. Under **Deployment details → Source**, choose **Other**. GitHub still runs the deployment through the workflow already in the repository. Selecting **Other** avoids generating a second workflow. Select **Review + create**, then **Create**. [Microsoft’s setup guide](https://learn.microsoft.com/en-us/azure/static-web-apps/external-providers)

Open the new resource’s **Overview** and copy the generated `*.azurestaticapps.net` site URL. Open **Manage deployment token** and copy the token separately. [Microsoft’s deployment token guide](https://learn.microsoft.com/en-us/azure/static-web-apps/deployment-token-management)

## 3. Configure GitHub Actions

In the GitHub repository, open **Settings → Secrets and variables → Actions**.

| Tab | Name | Value |
| --- | --- | --- |
| Secrets | `AZURE_STATIC_WEB_APPS_API_TOKEN` | The token from Azure’s **Manage deployment token** screen |
| Variables | `NEXT_PUBLIC_SITE_URL` | The complete public HTTPS site URL from Azure, without a path |
| Variables | `NEXT_PUBLIC_APP_STORE_URL` | Optional. Leave unset until there is a live Apple listing |

Paste the deployment token into GitHub’s secret field. The workflow reads it at deployment time. The `NEXT_PUBLIC_*` variables are public build settings.

## 4. Push to main

Run these from the root of the existing Backgammon repository. Substitute your GitHub repository URL if you used another name.

```sh
git remote add origin https://github.com/ba5eem/backgammon.git
git push origin HEAD:main
```

If you already configured an `origin`, check `git remote -v` and skip the first command when it shows the correct repository. `HEAD:main` pushes the current local commit to GitHub’s `main` even if your local branch has another name. Uncommitted local changes stay on your Mac.

In GitHub, open **Actions → Backgammon website**. The workflow runs lint and tests, compiles and validates the static export, and deploys it from `main`. Pull requests targeting `main` run the checks without deploying. You can also choose **Run workflow** on `main`. [Azure’s prebuilt artifact configuration](https://learn.microsoft.com/en-us/azure/static-web-apps/build-configuration?tabs=github-actions#skip-building-front-end-app)

## 5. Verify the public deployment

Open the Azure URL and test the homepage, `/opponents`, `/play`, `/privacy` and `/support` directly. Confirm that privacy and support return HTTP 200 in a signed-out browser and appear in the sitemap. Challenge an opponent from the directory, play through an AI turn, then use the game’s offline setup and confirm that a reload can resume the match offline and open Settings → About and support. The static export includes the engine, both service-worker resources, and the hosting headers. The public URL is a different browser origin from localhost, so local careers appear there only if you restore a backup.

To use a custom domain, add it under **Custom domains** on the Azure resource and follow its DNS instructions. After the domain shows as verified, update `NEXT_PUBLIC_SITE_URL` in GitHub and rerun the workflow on `main`. [Azure custom domain guide](https://learn.microsoft.com/en-us/azure/static-web-apps/custom-domain-external)

For updates, push to `main` or merge a pull request into it. To roll back, revert the relevant change and push the revert to `main`. The workflow builds and publishes that version.

## Check the build locally

From `web/`, run `npm ci` and `npm run build:azure`. The deployable directory is `web/out`. The project-root GitHub Actions workflow performs the same build on Linux.
