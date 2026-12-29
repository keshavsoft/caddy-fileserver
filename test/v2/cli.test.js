import test from "node:test";
import assert from "node:assert/strict";
import { run } from "../../src/v2/cli.js";

async function captureRun(args, { noColor = true } = {}) {
  const lines = [];
  const origLog = console.log;
  const origNoColor = process.env.NO_COLOR;
  const origExitCode = process.exitCode;

  process.exitCode = undefined;
  if (noColor) process.env.NO_COLOR = "1";
  console.log = (...items) => lines.push(items.join(" "));

  try {
    await run(args);
    return { output: lines.join("\n"), exitCode: process.exitCode };
  } finally {
    console.log = origLog;
    process.exitCode = origExitCode;
    if (origNoColor === undefined) delete process.env.NO_COLOR;
    else process.env.NO_COLOR = origNoColor;
  }
}

test("v2 cli: 'help', 'HELP', '-h', and '--help' display full validation guide with no error", async () => {
  for (const args of [["help"], ["HELP"], ["-h"], ["--help"]]) {
    const { output, exitCode } = await captureRun(args);
    assert.equal(exitCode, undefined, `expected clean exit for ${JSON.stringify(args)}`);
    assert.ok(!output.includes("No inputs provided"), `unexpected missing-input warning for ${args[0]}`);
    assert.ok(!output.includes("Running 10 read-only pre-flight checks"));
    assert.ok(!/\x1b\[/.test(output), "expected no ANSI escape codes when NO_COLOR=1");

    for (const num of ["[01]", "[02]", "[03]", "[04]", "[05]", "[06]", "[07]", "[08]", "[09]", "[10]"]) {
      assert.ok(output.includes(num), `help missing check ${num}`);
    }
    assert.ok(output.includes("npx caddy-fileserver <gitUrl> <domain>"));
    assert.ok(output.includes("npx caddy-fileserver help"));
    assert.ok(output.includes("/etc/caddy/caddy.json"));
    assert.ok(output.includes("init | check | audit | template | list"));
    assert.ok(output.includes("Exit 0"));
    assert.ok(output.includes("Exit 1"));
  }
});

test("v2 cli: no arguments shows missing-input banner and help guide", async () => {
  const { output, exitCode } = await captureRun([]);
  assert.equal(exitCode, undefined);
  assert.ok(output.includes("No inputs provided"));
  assert.ok(output.includes("THE 10 READ-ONLY VALIDATIONS"));
});

test("v2 cli: '-v' and '--version' print package version", async () => {
  for (const flag of ["-v", "--version"]) {
    const { output, exitCode } = await captureRun([flag]);
    assert.equal(exitCode, undefined);
    assert.equal(output.trim(), "1.2.0");
  }
});
