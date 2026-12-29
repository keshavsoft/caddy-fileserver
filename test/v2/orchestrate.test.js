import test from "node:test";
import assert from "node:assert/strict";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { writeFileSync, unlinkSync, existsSync } from "node:fs";
import { orchestrate } from "../../src/v2/orchestrate.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

test("orchestrate runs all 10 checks and reports PASS summary when everything is ready", async () => {
  const cfgPath = resolve(__dirname, "../fixtures/v2-orch-ok.json");
  const rootPath = resolve(__dirname, "../fixtures/v2-orch-new-folder");
  writeFileSync(cfgPath, JSON.stringify({ apps: { http: { servers: { srv0: { listen: [":443"], routes: [] } } } } }), "utf8");

  const logs = [];
  try {
    const report = await orchestrate(
      ["https://github.com/keshavsoft/aditya.git", "adityaortho.site"],
      {
        log: (line) => logs.push(line),
        configPath: cfgPath,
        rootPath,
        requireCaddy: true,
        deps: {
          execFile: (bin, args) => {
            if (bin === "git" && args[0] === "--version") return "git version 2.43.0\n";
            if (bin === "caddy" && args[0] === "version") return "v2.8.4\n";
            if (bin === "git" && args[0] === "ls-remote") return "abcdef123456\tHEAD\n";
            throw new Error(`Unexpected command: ${bin} ${args.join(" ")}`);
          },
          dnsResolve4: async () => ["203.0.113.10"],
          getLocalIps: () => ["203.0.113.10"]
        }
      }
    );

    assert.equal(report.ok, true);
    assert.deepEqual(report.summary, { passed: 10, failed: 0, skipped: 0, total: 10 });
    assert.equal(logs.length, 10);
    assert.equal(existsSync(rootPath), false); // Strictly read-only!
  } finally {
    if (existsSync(cfgPath)) unlinkSync(cfgPath);
  }
});

test("orchestrate logs FAIL and SKIP cleanly when inputs fail without mutating anything", async () => {
  const cfgPath = resolve(__dirname, "../fixtures/v2-orch-skip.json");
  writeFileSync(cfgPath, JSON.stringify({ apps: { http: { servers: { srv0: { listen: [":443"], routes: [] } } } } }), "utf8");

  const logs = [];
  try {
    const report = await orchestrate(["https://github.com/keshavsoft/aditya.git"], {
      log: (line) => logs.push(line),
      configPath: cfgPath,
      requireCaddy: false,
      deps: {
        execFile: () => "git version 2.43.0\n"
      }
    });

    assert.equal(report.ok, false);
    assert.equal(report.summary.total, 10);
    assert.ok(report.summary.failed >= 1);
    assert.ok(report.summary.skipped >= 1);
    assert.equal(logs.length, 10);
  } finally {
    if (existsSync(cfgPath)) unlinkSync(cfgPath);
  }
});
