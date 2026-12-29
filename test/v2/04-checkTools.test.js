import test from "node:test";
import assert from "node:assert/strict";
import { checkTools } from "../../src/v2/checks/04-checkTools.js";

test("04-checkTools passes when required binaries exist", () => {
  const res = checkTools({
    requireCaddy: true,
    execFile: (bin) => (bin === "git" ? "git version 2.43.0\n" : "v2.8.4\n")
  });
  assert.equal(res.ok, true);
  assert.equal(res.data.git.installed, true);
  assert.equal(res.data.caddy.installed, true);
});

test("04-checkTools fails clearly when git or caddy is missing", () => {
  const missingCaddy = checkTools({
    requireCaddy: true,
    execFile: (bin) => {
      if (bin === "caddy") {
        const err = new Error("ENOENT");
        err.code = "ENOENT";
        throw err;
      }
      return "git version 2.43.0\n";
    }
  });
  assert.equal(missingCaddy.ok, false);
  assert.match(missingCaddy.message, /caddy/);
});
