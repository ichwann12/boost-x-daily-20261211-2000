// Boost-X daily entry: hand the grader the list of quote posts.
//
// The bounty asks for a POSTS.json file naming the four posts made
// for this round. That file lives next to this program in the repo,
// and the job here is simply to place an exact copy of it into the
// output directory the harness points us at.

import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Anchor every path to this file's own location. The grader may
// launch us from any working directory, so cwd is never trusted.
const here = dirname(fileURLToPath(import.meta.url));
const sourceFile = join(here, "POSTS.json");

// The harness advertises where results belong through the
// environment. Prefer the dedicated output variable, fall back to
// the older bot directory variable, and only then to "." so a
// manual local run still does something sensible.
function pickOutputDir(): string {
  const fromEnv =
    process.env.MAKEFUN_OUTPUT_DIR ?? process.env.MAKEFUN_BOT_DIR;
  if (fromEnv && fromEnv.trim().length > 0) {
    return fromEnv;
  }
  return ".";
}

// Sanity-check the payload before shipping it: it must parse as
// JSON, hold a "posts" array, and every entry must look like an
// X status URL. Failing loudly here beats silently handing the
// grader a malformed file.
function checkPostsFile(): void {
  const raw = readFileSync(sourceFile, "utf8");
  const parsed: unknown = JSON.parse(raw);
  if (typeof parsed !== "object" || parsed === null) {
    throw new Error("POSTS.json must contain a JSON object");
  }
  const posts = (parsed as { posts?: unknown }).posts;
  if (!Array.isArray(posts) || posts.length === 0) {
    throw new Error('POSTS.json must contain a non-empty "posts" array');
  }
  for (const entry of posts) {
    if (
      typeof entry !== "string" ||
      !/^https:\/\/x\.com\/[^/]+\/status\/\d+$/.test(entry)
    ) {
      throw new Error(`Unexpected post URL in POSTS.json: ${String(entry)}`);
    }
  }
}

function main(): void {
  checkPostsFile();
  const outDir = pickOutputDir();

  // The output directory may not exist yet on a first run.
  // Creating it recursively is safe whether or not it is already
  // there. Note: we never change permissions on the directory
  // itself -- the harness owns it and may mount it read-managed.
  mkdirSync(outDir, { recursive: true });

  const destFile = join(outDir, "POSTS.json");

  // A straight byte-for-byte copy keeps the output deterministic:
  // same repo file in, same bytes out, on every run.
  copyFileSync(sourceFile, destFile);
}

main();
