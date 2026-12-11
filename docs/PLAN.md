# CodeHub Deployment Plan

## Objective

Publish the CodeHub catalog as a static website, automatically, every time the
site source on `main` changes.

* Repository: <https://github.com/pyhoon/CodeHub>
* Site entry point: `source/index.html`
* Catalog data: `source/projects.json`
* Expected URL: <https://pyhoon.github.io/CodeHub/>

## Current state

| Item | Status |
| :--- | :--- |
| Static site source | `source/index.html` + `source/projects.json` |
| Build step required | None (vanilla HTML/CSS/JS, CDN assets) |
| Package manager / bundler | None |
| CI/CD | None yet |
| Existing deployment config | None |

Because there is no build step, deployment is just "publish the `source/`
folder". GitHub Pages can serve that folder directly.

## Chosen approach: GitHub Pages via GitHub Actions

GitHub Pages is the lowest-maintenance option here:

* Free for public repositories and already hosted by GitHub.
* No extra accounts or secrets to manage.
* Deployment is versioned alongside the code.
* Relative paths in `index.html` (`./projects.json`) work at any subpath,
  including `/CodeHub/`.

Alternatives considered:

| Option | Why not (for now) |
| :--- | :--- |
| GitHub Pages from `/docs` branch folder | Would require copying `source/` into `docs/`; the repo already uses `docs/` for planning docs. |
| Netlify / Vercel / Cloudflare Pages | Viable later for custom headers, redirects, or previews, but adds an external service for a site with no build step. |
| Manual upload / `gh-pages` branch push | Error-prone and not automated. |

## Pipeline design

File: `.github/workflows/deploy-pages.yml`

1. **Trigger** — push to `main` touching `source/**`, the workflow itself, or the
   validator; plus manual `workflow_dispatch`.
2. **Build job**
   * Check out the repository.
   * Run `node scripts/validate-catalog.mjs` to fail fast on malformed
     `projects.json` (missing fields, unknown categories/platforms, duplicate
     names). This prevents publishing a page whose catalog cannot render.
   * Configure Pages and upload `source/` as the Pages artifact.
3. **Deploy job** — publish the artifact to the `github-pages` environment.

Permissions are least-privilege (`contents: read`, `pages: write`,
`id-token: write`), and the `pages` concurrency group serializes deployments so
two pushes cannot race.

## One-time setup (repository owner)

In GitHub: **Settings → Pages → Build and deployment → Source = GitHub Actions**.
No token or secret is needed; the workflow uses the short-lived `GITHUB_TOKEN`.

Optionally, protect the `github-pages` environment (Settings → Environments) or
require a review before deployment.

## First deployment

```powershell
git add .github scripts docs source
git commit -m "Add GitHub Pages deployment pipeline"
git push origin main
```

Then watch **Actions → Deploy to GitHub Pages**. The deployment URL is shown in
the run summary and in the `github-pages` environment.

## Verification checklist

- [ ] Workflow run is green.
- [ ] <https://pyhoon.github.io/CodeHub/> loads the header, filters, and project cards.
- [ ] `/CodeHub/projects.json` returns the catalog JSON (no 404).
- [ ] Category pills, platform filter, and search all work.
- [ ] Project links use `https://` and open in a new tab.

Local preview without deploying:

```powershell
cd source
npx --yes serve -l 8080
# or any static file server, e.g. VS Code Live Server
```

## Rollback

* Fast: **Actions → Deploy to GitHub Pages → Re-run** an earlier successful run.
* Durable: revert the offending commit on `main` and let the workflow redeploy.
* Emergency: Settings → Pages → switch Source back to **Deploy from a branch**
  if the Actions pipeline is broken.

## Known issue fixed alongside this plan

`source/index.html` pointed at placeholder CDN URLs
(`https://tailwindcss.com`, `https://jsdelivr.net`), which would not load
Tailwind or Alpine and would leave the deployed page unstyled and non-interactive.
They now point at `https://cdn.tailwindcss.com` and the Alpine.js jsDelivr CDN.

## Future improvements

1. Pin CDN versions for reproducible rendering, or vendor assets into `source/`.
2. Add a custom domain (`CNAME`) if the site moves off `github.io`.
3. Pre-render project cards at build time for SEO and no-JS support.
4. Add link checking / Lighthouse CI once there is a build job to attach it to.
5. Replace placeholder `https://github.com` links in `projects.json` with real
   repository URLs before announcing the site.
