import { readFileSync } from "node:fs";
import { RELEASE } from "../release.ts";

/** Prints the notes for the version in package.json, and fails if nobody wrote any. */
const sections = readFileSync("CHANGELOG.md", "utf8").split(/^## /m).slice(1);
const section = sections.find((text) => text.startsWith(`${RELEASE.version} `));
const notes = section?.split("\n").slice(1).join("\n").trim();
if (!notes) throw new Error(`CHANGELOG.md has no notes for ${RELEASE.version}`);
console.log(notes);
