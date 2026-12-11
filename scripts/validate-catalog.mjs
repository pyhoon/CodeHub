// Validates source/projects.json before it is published to GitHub Pages.
// Run locally with: node scripts/validate-catalog.mjs

import { readFileSync } from "node:fs";

const catalogPath = process.argv[2] ?? new URL("../source/projects.json", import.meta.url);
const allowedCategories = new Set([
  "Frameworks & Servers",
  "Database & ORM",
  "UI & Reporting",
  "Starter Kits & Commercial",
]);
const allowedPlatforms = new Set(["B4A", "B4i", "B4J", "B4X"]);
const requiredStringFields = ["name", "category", "description", "repoUrl", "cta"];

const errors = [];
const fail = (message) => errors.push(message);

let projects;
try {
  projects = JSON.parse(readFileSync(catalogPath, "utf8"));
} catch (error) {
  console.error(`✖ Could not read or parse ${catalogPath}: ${error.message}`);
  process.exit(1);
}

if (!Array.isArray(projects)) {
  console.error("✖ source/projects.json must contain a JSON array.");
  process.exit(1);
}

if (projects.length === 0) {
  fail("Catalog is empty; at least one project is required.");
}

const seenNames = new Set();

projects.forEach((project, index) => {
  const label = `projects[${index}]${project?.name ? ` (${project.name})` : ""}`;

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

  if (typeof project.repoUrl === "string" && !/^https:\/\//i.test(project.repoUrl)) {
    fail(`${label}: "repoUrl" must start with https://.`);
  }

  if (project.forumUrl && typeof project.forumUrl === "string" && !/^https:\/\//i.test(project.forumUrl)) {
    fail(`${label}: "forumUrl" must be empty or start with https://.`);
  }
});

if (errors.length > 0) {
  console.error(`✖ Catalog validation failed (${errors.length} issue(s)):`);
  for (const error of errors) {
    console.error(`  - ${error}`);
  }
  process.exit(1);
}

console.log(`✔ Catalog OK: ${projects.length} projects across ${new Set(projects.map((p) => p.category)).size} categories.`);
