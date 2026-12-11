# Manually Adding Private Projects

The public catalog in `source/projects.json` is generated from your public
GitHub repositories. Projects that are not public (closed-source, client work,
internal tools) are **not** scanned and are never written by that scan.

Add them by hand in:

```
source/private-projects.json
```

The site merges this file with the public catalog when it loads, so private
entries appear in the same grid, filters, and counts.

> **Visibility warning:** this repository and the published site are public.
> "Private" here means the *repository* is private. Do not put credentials,
> client names, internal URLs, or confidential details in this file. Describe
> the project at the level you are comfortable publishing.

## Entry format

The file is a JSON array. Start from `[]` and add objects:

```json
[
  {
    "name": "Acme Inventory Cloud",
    "category": "Apps & Examples",
    "tier": "Commercial",
    "price": "Commercial",
    "platforms": ["B4J", "Web"],
    "description": "Private multi-tenant inventory and billing system for retail clients.",
    "repoUrl": "",
    "forumUrl": "",
    "cta": "Details",
    "private": true
  }
]
```

### Fields

| Field | Required | Notes |
| :--- | :---: | :--- |
| `name` | Yes | Must be unique across public and private entries. |
| `category` | Yes | One of the categories listed below. |
| `description` | Yes | One or two sentences shown on the card. |
| `platforms` | Yes | Non-empty array, e.g. `["B4J", "Web"]`. |
| `cta` | Yes | Link label. Ignored when `repoUrl` is empty. |
| `private` | Recommended | Set `true` for entries without a public repo link. |
| `repoUrl` | No | Public product/contact page. Leave `""` or omit for "Private — on request". |
| `forumUrl` | No | B4X forum thread, if any. Leave `""` or omit. |
| `tier` | No | One of `Open Source`, `Starter Kit`, `Commercial`, `Experimental`, `Proprietary`. |
| `price` | No | e.g. `Free`, `Commercial`, `Internal use`, `$15`. Omit to show a **Private** badge. |

### Categories

- `Frameworks & Servers`
- `Database & ORM`
- `UI & Reporting`
- `Libraries & Components`
- `Tools & Utilities`
- `Templates & Boilerplates`
- `Apps & Examples`
- `Learning & Resources`
- `Legacy & Non-B4X`
- `Freelance`
- `Starter Kits & Commercial`

### Platforms

`B4A`, `B4i`, `B4J`, `B4R`, `B4X`, `VB6`, `VB.NET`, `PHP`, `Python`, `Java`,
`Web`, `CLI`, `Other`.

## How the card renders

- With `repoUrl`: the CTA is a clickable link.
- Without `repoUrl` and with `"private": true`: the card shows
  **Private — on request** and a small **Private** badge.
- With no `price`: the price badge shows **Private**.
- With `"tier": "Experimental"`: the card also shows an **Experimental** badge.
- With `"tier": "Proprietary"`: the card also shows a **Proprietary** badge.

## Steps to add or edit

1. Open `source/private-projects.json`.
2. Add or edit an object. Keep valid JSON: commas between objects, double quotes.
3. Validate both files:

   ```powershell
   node scripts/validate-catalog.mjs
   ```

   It should print something like:

   ```
   ✔ Catalog OK: 226 projects (183 public + 43 private) across 11 categories.
   ```

4. Preview locally:

   ```powershell
   npx --yes serve source -l 8080
   ```

   Open <http://localhost:8080> and check the card, badge, filters, and counts.

5. Commit and push. The GitHub Actions workflow validates the combined catalog
   and redeploys the site automatically:

   ```powershell
   git add source/private-projects.json
   git commit -m "Add private project: Acme Inventory Cloud"
   git push origin main
   ```

## Notes

- The scanner only manages `source/projects.json`; it never edits
  `source/private-projects.json`.
- Commercial, freelance, and experimental private projects are maintained here,
  with their public website/store links kept as action links where available.
- Removing an entry is just deleting its object from the array.
- If you add a public product page later, put it in `repoUrl` and change `cta`
  (for example `Visit Site`); the "Private — on request" text disappears.
