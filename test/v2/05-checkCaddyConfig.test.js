import test from "node:test";
import assert from "node:assert/strict";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { writeFileSync, unlinkSync, existsSync } from "node:fs";
import { checkCaddyConfig } from "../../src/v2/checks/05-checkCaddyConfig.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

test("05-checkCaddyConfig passes and prefers :443 server block", () => {
  const file = resolve(__dirname, "../fixtures/v2-caddy-ok.json");
  writeFileSync(
    file,
    JSON.stringify({
      apps: {
        http: {
          servers: {
            httpOnly: { listen: [":80"], routes: [] },
            httpsMain: { listen: [":443"], routes: [] }
          }
        }
      }
    }),
    "utf8"
  );
  try {
    const res = checkCaddyConfig({ configPath: file });
    assert.equal(res.ok, true);
    assert.equal(res.data.targetServerKey, "httpsMain");
    assert.equal(res.data.hasHttpsListener, true);
  } finally {
    if (existsSync(file)) unlinkSync(file);
  }
});

test("05-checkCaddyConfig fails on missing file, invalid JSON, or missing servers", () => {
  assert.equal(checkCaddyConfig({ configPath: resolve(__dirname, "does-not-exist.json") }).ok, false);

  const badJson = resolve(__dirname, "../fixtures/v2-caddy-bad.json");
  const noSrv = resolve(__dirname, "../fixtures/v2-caddy-nosrv.json");
  writeFileSync(badJson, "{ broken", "utf8");
  writeFileSync(noSrv, JSON.stringify({ apps: { http: { servers: {} } } }), "utf8");
  try {
    assert.equal(checkCaddyConfig({ configPath: badJson }).ok, false);
    assert.equal(checkCaddyConfig({ configPath: noSrv }).ok, false);
  } finally {
    if (existsSync(badJson)) unlinkSync(badJson);
    if (existsSync(noSrv)) unlinkSync(noSrv);
  }
});
