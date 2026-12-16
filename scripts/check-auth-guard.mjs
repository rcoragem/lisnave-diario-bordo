#!/usr/bin/env node
// Static gate (D-02/AUTH-04): every 'use server' module (except the auth
// entry points) and every protected page/layout must call requireSession().
// No file may call the insecure getSession() API. Run via `npm run check:auth-guard`.

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const SRC_DIR = "src";
const ALLOWLIST = new Set([
  "src/app/login/actions.ts",
  "src/app/register/actions.ts",
  "src/app/auth/actions.ts",
]);

function toPosix(p) {
  return p.split("\\").join("/");
}

function walk(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      walk(full, files);
    } else if (/\.(ts|tsx)$/.test(entry)) {
      files.push(full);
    }
  }
  return files;
}

function startsWithUseServer(source) {
  const stripped = source
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/^\s*\/\*[\s\S]*?\*\//, "")
    .trimStart();
  return stripped.startsWith("'use server'") || stripped.startsWith('"use server"');
}

const files = walk(SRC_DIR);
const violations = [];
let checked = 0;

for (const file of files) {
  const posixPath = toPosix(file);
  const source = readFileSync(file, "utf8");
  checked += 1;

  if (source.includes("getSession(")) {
    violations.push(`AUTH-GUARD: rule-c-no-getSession ${posixPath}`);
  }

  if (startsWithUseServer(source) && !ALLOWLIST.has(posixPath)) {
    if (!source.includes("requireSession(")) {
      violations.push(`AUTH-GUARD: rule-a-use-server-requires-session ${posixPath}`);
    }
  }

  const isProtectedPageOrLayout =
    posixPath.startsWith("src/app/(protected)/") &&
    (posixPath.endsWith("/page.tsx") || posixPath.endsWith("/layout.tsx"));

  if (isProtectedPageOrLayout && !source.includes("requireSession(")) {
    violations.push(`AUTH-GUARD: rule-b-protected-requires-session ${posixPath}`);
  }
}

if (violations.length > 0) {
  for (const v of violations) console.error(v);
  process.exit(1);
}

console.log(`AUTH-GUARD OK (${checked} files checked)`);
