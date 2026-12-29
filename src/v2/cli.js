import { run as runV1 } from "../v1/cli.js";
import { orchestrate } from "./orchestrate.js";

const VERSION = "1.2.0";
const V1_COMMANDS = new Set(["init", "check", "audit", "template", "list"]);

function createStyler() {
  const enabled = Boolean(process.stdout.isTTY && !process.env.NO_COLOR);
  const wrap = (code) => (enabled ? (text) => `\x1b[${code}m${text}\x1b[0m` : (text) => text);
  return {
    bold: wrap("1"),
    dim: wrap("2"),
    cyan: wrap("36"),
    green: wrap("32"),
    yellow: wrap("33"),
    red: wrap("31")
  };
}

function boxLine(text, innerWidth, border, format = (s) => s) {
  const padded = text.padEnd(innerWidth, " ");
  return `${border("│")}${format(padded)}${border("│")}`;
}

export function printHelp(isMissing = false) {
  const c = createStyler();
  const innerWidth = 74;
  const top = c.cyan(`╭${"─".repeat(innerWidth)}╮`);
  const bottom = c.cyan(`╰${"─".repeat(innerWidth)}╯`);
  const rule = c.dim("─".repeat(76));
  const heading = (title) => `\n${c.bold(c.cyan(title))}\n${rule}`;

  const lines = [
    "",
    top,
    boxLine(`  caddy-fileserver  v${VERSION}`, innerWidth, c.cyan, (s) => c.bold(s)),
    boxLine("  Read-Only Pre-Flight Validator  ·  Git Repo → Caddy Static Site", innerWidth, c.cyan, c.dim),
    bottom
  ];

  if (isMissing) {
    lines.push(
      "",
      c.yellow("  ⚠️  No inputs provided! Showing full usage & validation guide.")
    );
  }

  lines.push(
    heading("SAFETY GUARANTEE"),
    `  ${c.green("100% read-only.")} Makes zero changes to disk, Git, or Caddy JSON.`,
    "  Accepts 2 direct positional inputs only — no flags allowed for validation.",

    heading("HOW TO RUN"),
    `  ${c.bold("Validate (v2)")}   ${c.green("npx caddy-fileserver <gitUrl> <domain>")}`,
    `  ${c.bold("Show Help")}       ${c.green("npx caddy-fileserver help")}   ${c.dim("(also -h, --help, or no args)")}`,
    `  ${c.bold("Show Version")}    ${c.green("npx caddy-fileserver -v")}     ${c.dim("(also --version)")}`,

    heading("EXAMPLES"),
    `  ${c.dim("# Public HTTPS repository")}`,
    "  npx caddy-fileserver https://github.com/keshavsoft/aditya.git adityaortho.site",
    "",
    `  ${c.dim("# SSH (SCP-style) repository")}`,
    "  npx caddy-fileserver git@github.com:owner/site.git app.example.com",
    "",
    `  ${c.dim("# Protocol & trailing slash are auto-normalized to lowercase hostname")}`,
    "  npx caddy-fileserver https://github.com/owner/site.git https://Example.COM/",

    heading("THE 10 READ-ONLY VALIDATIONS"),
    `  ${c.cyan("[01]")} ${c.bold("Arguments")}              Exactly 2 direct positional args: <gitUrl> <domain>.`,
    "                              Flags starting with '-' are rejected.",
    "",
    `  ${c.cyan("[02]")} ${c.bold("Git URL format")}         https://, http://, ssh://, git:// (with repo path)`,
    "                              or SCP-style user@host:owner/repo.git.",
    "                              No leading '-' or whitespace/control characters.",
    `                              ${c.dim("· Skips if [01] fails.")}`,
    "",
    `  ${c.cyan("[03]")} ${c.bold("Domain format")}          Valid DNS hostname (≤253 chars; no path, port, or`,
    "                              wildcard). Strips http(s)://, trailing '/', and",
    "                              lowercases automatically.",
    `                              ${c.dim("· Skips if [01] fails.")}`,
    "",
    `  ${c.cyan("[04]")} ${c.bold("Required tools")}         Verifies 'git' is in PATH (5s timeout). On Linux,`,
    "                              also requires 'caddy' (skipped on non-Linux).",
    "",
    `  ${c.cyan("[05]")} ${c.bold("Caddy config")}           File exists, parses as valid JSON, and defines at`,
    "                              least one server under apps.http.servers",
    "                              (prefers a server with a :443 listener).",
    "",
    `  ${c.cyan("[06]")} ${c.bold("Domain not in Caddy")}    Scans every server block (case-insensitive) for`,
    "                              the domain. Reports server, route index & handler",
    "                              if already configured.",
    `                              ${c.dim("· Skips if [03] or [05] fails.")}`,
    "",
    `  ${c.cyan("[07]")} ${c.bold("Folder not on disk")}     Target folder must not already exist, and parent`,
    "                              directory must be writable (on non-Linux, checks",
    "                              the nearest existing ancestor directory).",
    `                              ${c.dim("· Skips if [03] fails.")}`,
    "",
    `  ${c.cyan("[08]")} ${c.bold("DNS resolves")}           Queries A records with AAAA fallback when no IPv4`,
    "                              records exist (reports NXDOMAIN or DNS errors).",
    `                              ${c.dim("· Skips if [03] fails.")}`,
    "",
    `  ${c.cyan("[09]")} ${c.bold("DNS matches server IP")}  Compares DNS records to local non-internal IPs,`,
    "                              falling back to api.ipify.org for NAT VPS hosts",
    "                              (3.5s timeout).",
    `                              ${c.dim("· Skips if [08] fails.")}`,
    "",
    `  ${c.cyan("[10]")} ${c.bold("Git repo accessible")}    Runs 'git ls-remote --exit-code -- <url> HEAD'`,
    "                              with prompts disabled (GIT_TERMINAL_PROMPT=0,",
    "                              SSH BatchMode=yes, 15s timeout). Fails if empty,",
    "                              private, missing, or unreachable.",
    `                              ${c.dim("· Skips if [02] fails or git is missing.")}`,

    heading("DEFAULT PATHS (AUTO-DETECTED)"),
    `  ${c.bold("Caddy JSON")}      1. /etc/caddy/caddy.json`,
    "                  2. ./caddy.json",
    "                  3. ./samples/caddy.sample.json",
    "                  4. ../caddy.json",
    `  ${c.bold("Document Root")}   /usr/share/<domain>   ${c.dim("(Linux or when /etc/caddy exists)")}`,
    `                  ./public/<domain>     ${c.dim("(other platforms)")}`,

    heading("STATUS & EXIT CODES"),
    `  ${c.green("✅ PASS")}   Check passed.`,
    `  ${c.red("❌ FAIL")}   Check failed — see output message for reason & fix.`,
    `  ${c.yellow("⏭️ SKIP")}   Skipped because a prerequisite check failed.`,
    "",
    `  ${c.bold("Exit 0")}    All 10/10 checks passed (READY — nothing changed).`,
    `  ${c.bold("Exit 1")}    One or more checks failed or were skipped (NOT READY).`,

    heading("LEGACY v1 COMMANDS (preserved unchanged)"),
    "  init | check | audit | template | list",
    `  ${c.dim("Run any v1 command with --help for details, e.g.:")}`,
    `    ${c.green("npx caddy-fileserver init --help")}`,
    "",
    `  ${c.dim("Docs  https://keshavsoft.github.io/caddy-fileserver/")}`,
    ""
  );

  console.log(lines.join("\n"));
}

export async function run(args = process.argv.slice(2)) {
  if (args.length === 0) {
    printHelp(true);
    return;
  }

  if (
    args.length === 1 &&
    (args[0] === "-h" || args[0] === "--help" || args[0].toLowerCase() === "help")
  ) {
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
