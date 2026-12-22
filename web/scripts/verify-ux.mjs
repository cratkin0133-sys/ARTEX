import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const webRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const includeBuild = process.argv.includes("--build");

const checks = [
  {
    name: "accessibility lint",
    args: ["exec", "--", "biome", "lint", "--only=lint/a11y", "src"],
  },
  {
    name: "translation coverage",
    args: ["run", "test:i18n"],
  },
];

if (includeBuild) {
  checks.push({ name: "production build", args: ["run", "build"] });
}

for (const check of checks) {
  process.stdout.write(`\n[verify:ux] ${check.name}\n`);
  const result = spawnSync(npm, check.args, { cwd: webRoot, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

process.stdout.write("\n[verify:ux] all checks passed\n");
