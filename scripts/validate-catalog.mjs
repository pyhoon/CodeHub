// Validates the public catalog and the manually maintained private list.
// Run locally with: node scripts/validate-catalog.mjs
//
// Public entries come from the repository scan in source/projects.json.
// Private/closed-source entries live in source/private-projects.json and are
// merged into the site at load time. That file is never touched by the scan.

import { existsSync, readFileSync } from "node:fs";

const publicPath = process.argv[2] ?? new URL("../source/projects.json", import.meta.url);
const privatePath = new URL("../source/private-projects.json", import.meta.url);

const allowedCategories = new Set([
  "Frameworks & Servers",
  "Database & ORM",
  "UI & Reporting",
  "Libraries & Components",
  "Tools & Utilities",
  "Templates & Boilerplates",
  "Apps & Examples",
  "Learning & Resources",
  "Legacy & Non-B4X",
  "Freelance",
  "Starter Kits & Commercial",
]);
const allowedPlatforms = new Set([
  "B4A",
  "B4i",
  "B4J",
  "B4R",
  "B4X",
  "VB6",
  "VB.NET",
  "PHP",
  "Python",
  "Java",
  "Web",
  "CLI",
  "Other",
]);
const requiredStringFields = ["name", "category", "description", "cta"];
const allowedTiers = new Set([
  "Open Source",
  "Starter Kit",
  "Commercial",
  "Experimental",
  "Proprietary",
]);
const placeholderHosts = new Set([
  "github.com",
  "www.github.com",
  "ko-fi.com",
  "www.ko-fi.com",
  "shields.io",
  "www.shields.io",
  "b4x.com",
  "www.b4x.com",
]);

const isBarePlaceholder = (value) => {
  try {
    const url = new URL(value);
    return (
      placeholderHosts.has(url.hostname.toLowerCase()) &&
      (url.pathname === "" || url.pathname === "/") &&
      !url.search &&
      !url.hash
    );
  } catch {
    return false;
  }
};

const errors = [];
const fail = (message) => errors.push(message);

const readCatalog = (path, label, required) => {
  if (!existsSync(path)) {
    if (required) {
      fail(`${label} is missing.`);
    }
    return [];
  }

  let items;
  try {
    items = JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    fail(`${label}: could not read or parse JSON (${error.message}).`);
    return [];
  }

  if (!Array.isArray(items)) {
    fail(`${label} must contain a JSON array.`);
    return [];
  }

  return items;
};

const publicProjects = readCatalog(publicPath, "source/projects.json", true);
const privateProjects = readCatalog(privatePath, "source/private-projects.json", false);

if (publicProjects.length + privateProjects.length === 0) {
  fail("The catalog is empty; at least one project is required.");
}

const seenNames = new Set();

const validateEntries = (items, source) => {
  items.forEach((project, index) => {
    const label = `${source}[${index}]${project?.name ? ` (${project.name})` : ""}`;

    if (project === null || typeof project !== "object" || Array.isArray(project)) {
      fail(`${label} must be an object.`);
      return;
    }

    for (const field of requiredStringFields) {
      if (typeof project[field] !== "string" || project[field].trim() === "") {
        fail(`${label}: "${field}" must be a non-empty string.`);
      }
    }

    if (typeof project.name === "string") {
      if (seenNames.has(project.name)) {
        fail(`${label}: duplicate name "${project.name}".`);
      }
      seenNames.add(project.name);
    }

    if (project.private !== undefined && typeof project.private !== "boolean") {
      fail(`${label}: "private" must be true or false when present.`);
    }

    if (project.tier !== undefined && !allowedTiers.has(project.tier)) {
      fail(`${label}: tier "${project.tier}" is not one of ${[...allowedTiers].join(", ")}.`);
    }

    if (!allowedCategories.has(project.category)) {
      fail(
        `${label}: category "${project.category}" is not one of ` +
          [...allowedCategories].join(", ") + "."
      );
    }

    if (!Array.isArray(project.platforms) || project.platforms.length === 0) {
      fail(`${label}: "platforms" must be a non-empty array.`);
    } else {
      for (const platform of project.platforms) {
        if (!allowedPlatforms.has(platform)) {
          fail(`${label}: platform "${platform}" is not one of ${[...allowedPlatforms].join(", ")}.`);
        }
      }
    }

    const repoUrl = typeof project.repoUrl === "string" ? project.repoUrl.trim() : "";

    if (repoUrl) {
      if (!/^https:\/\//i.test(repoUrl)) {
        fail(`${label}: "repoUrl" must start with https://.`);
      } else if (isBarePlaceholder(repoUrl)) {
        fail(`${label}: "repoUrl" points to a placeholder (${repoUrl}); use the real project or product URL.`);
      }
    } else if (!project.private) {
      fail(`${label}: "repoUrl" is required for public projects (set "private": true to omit it).`);
    }

    if (project.forumUrl && typeof project.forumUrl === "string") {
      if (!/^https:\/\//i.test(project.forumUrl)) {
        fail(`${label}: "forumUrl" must be empty or start with https://.`);
      } else if (isBarePlaceholder(project.forumUrl)) {
        fail(`${label}: "forumUrl" points to a placeholder (${project.forumUrl}).`);
      }
    }
  });
};

validateEntries(publicProjects, "projects");
validateEntries(privateProjects, "private-projects");

if (errors.length > 0) {
  console.error(`✖ Catalog validation failed (${errors.length} issue(s)):`);
  for (const error of errors) {
    console.error(`  - ${error}`);
  }
  process.exit(1);
}

const allProjects = [...publicProjects, ...privateProjects];
console.log(
  `✔ Catalog OK: ${allProjects.length} projects ` +
    `(${publicProjects.length} public + ${privateProjects.length} private) ` +
    `across ${new Set(allProjects.map((p) => p.category)).size} categories.`
);
