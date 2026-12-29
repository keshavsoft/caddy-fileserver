import { run as runV1 } from "../v1/cli.js";
import { orchestrate } from "./orchestrate.js";

const VERSION = "1.2.0";
const V1_COMMANDS = new Set(["init", "check", "audit", "template", "list"]);

export function printHelp(isMissing = false) {
  const header = isMissing
    ? "⚠️  No inputs provided! Usage:"
    : "caddy-fileserver (v2) — Read-Only Pre-Flight Validator for Git → Caddy Static Sites";

  console.log(`
============================================================
  ${header}
============================================================

✨ VALIDATE ONLY (v2 — Zero flags, zero writes, 10 checks)
    Command : npx caddy-fileserver <gitUrl> <domain>
    Sample  : npx caddy-fileserver https://github.com/keshavsoft/aditya.git adityaortho.site

    Checks  : 01. Arguments (2 direct inputs, no flags)
              02. Git URL format
              03. Domain format
              04. Required tools (git, caddy on Linux)
              05. Caddy config exists & is valid JSON
              06. Domain not already in Caddy
              07. Target folder not already on disk
              08. DNS resolves (A / AAAA)
              09. DNS matches this server's IP
              10. Git repo accessible without login prompts

LEGACY v1 COMMANDS (preserved unchanged):
    init | check | template | list

    -h, --help      Show this guide
    -v, --version   Show version (${VERSION})
============================================================
`);
}

export async function run(args = process.argv.slice(2)) {
  if (args.length === 0) {
    printHelp(true);
    return;
  }

  if (args.length === 1 && (args[0] === "-h" || args[0] === "--help")) {
    printHelp(false);
    return;
  }

  if (args.length === 1 && (args[0] === "-v" || args[0] === "--version")) {
    console.log(VERSION);
    return;
  }

  if (V1_COMMANDS.has(args[0].toLowerCase())) {
    await runV1(args);
    return;
  }

  console.log(`\nRunning 10 read-only pre-flight checks (no files or Caddy config will be modified)...\n`);
  const report = await orchestrate(args);
  const { passed, failed, skipped, total } = report.summary;

  console.log(`\n------------------------------------------------------------`);
  console.log(`Summary : PASS ${passed} / ${total} | FAIL ${failed} | SKIP ${skipped}`);
  console.log(`Status  : ${report.ok ? "✅ READY (all checks passed — nothing changed)" : "❌ NOT READY (fix failed checks above)"}`);
  console.log(`------------------------------------------------------------\n`);

  if (!report.ok) {
    process.exitCode = 1;
  }
}

export default run;
