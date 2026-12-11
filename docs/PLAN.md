# CodeHub Deployment Plan

## Objective

Publish the CodeHub catalog as a static website, automatically, every time the
site source on `main` changes.

* Repository: <https://github.com/pyhoon/CodeHub> (public)
* Site entry point: `source/index.html`
* Catalog data: `source/projects.json`
* Live URL: <https://pyhoon.github.io/CodeHub/>
* Status: deployed and verified on 2026-12-11

## Current state

| Item | Status |
| :--- | :--- |
| Static site source | `source/index.html` + `source/projects.json` + `source/private-projects.json` |
| Catalog size | 174 public entries plus manual private entries |
| Build step required | None (vanilla HTML/CSS/JS, CDN assets) |
| Package manager / bundler | None |
| CI/CD | GitHub Actions (`.github/workflows/deploy-pages.yml`) |
| Existing deployment config | GitHub Pages, source = GitHub Actions |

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
     `projects.json` or `private-projects.json` (missing fields, unknown
     categories/platforms, duplicate names, placeholder links). This prevents
     publishing a page whose catalog cannot render.
   * Configure Pages and upload `source/` as the Pages artifact.
3. **Deploy job** — publish the artifact to the `github-pages` environment.

Permissions are least-privilege (`contents: read`, `pages: write`,
`id-token: write`), and the `pages` concurrency group serializes deployments so
two pushes cannot race.

## One-time setup (completed)

In GitHub: **Settings → Pages → Build and deployment → Source = GitHub Actions**.
No token or secret is needed; the workflow uses the short-lived `GITHUB_TOKEN`.

Optionally, protect the `github-pages` environment (Settings → Environments) or
require a review before deployment.

## Deployment history

The initial deployment ran from commit `c9eedf9` and completed successfully
([run #48725665534](https://github.com/pyhoon/CodeHub/actions/runs/48725665534)).
Subsequent pushes to `main` that touch `source/**` redeploy automatically.

## Verification checklist

- [x] Workflow run is green.
- [x] <https://pyhoon.github.io/CodeHub/> loads the header, filters, and project cards.
- [x] `/CodeHub/projects.json` returns the catalog JSON (no 404).
- [x] Category pills, platform filter, and search all work.
- [x] Category and platform counts match the combined public + manual private
  catalog in `source/projects.json` and `source/private-projects.json`.
- [x] Project links use `https://` and open in a new tab.
- [x] All catalog, forum, documentation, and support links resolve (LinkedIn
  blocks bot requests with HTTP 999 but the profile URL is correct; B4X
  temporarily rate-limits some forum checks with HTTP 429).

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

## Fixes applied alongside this plan

* `source/index.html` pointed at placeholder CDN URLs
  (`https://tailwindcss.com`, `https://jsdelivr.net`), which would not load
  Tailwind or Alpine and would leave the deployed page unstyled and non-interactive.
  They now point at `https://cdn.tailwindcss.com` and the Alpine.js jsDelivr CDN.
* The catalog and README used bare placeholder links (`https://github.com`,
  `https://ko-fi.com`, `https://shields.io`). They now point at the real
  repositories, B4X forum threads, documentation site, and support pages.
* Platform tags and descriptions were corrected against each project's current
  documentation (for example Charta and Repot support B4J and B4A, while
  ChocoBun and MyDonePOS are B4J-only).
* The catalog was expanded from 10 listed projects to **176 entries**,
  including non-B4X work, with type and platform counts shown on the site and
  in the README. Forks (40), archived repositories, and the profile/assets
  repos are intentionally excluded; private/closed-source entries are added
  manually in `source/private-projects.json`.

## Future improvements

1. Pin CDN versions for reproducible rendering, or vendor assets into `source/`.
2. Add a custom domain (`CNAME`) if the site moves off `github.io`.
3. Pre-render project cards at build time for SEO and no-JS support.
4. Add scheduled link checking / Lighthouse CI in a separate workflow.
5. Add screenshots or project logos to the catalog cards.
