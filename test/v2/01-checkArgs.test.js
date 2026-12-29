import test from "node:test";
import assert from "node:assert/strict";
import { checkArgs } from "../../src/v2/checks/01-checkArgs.js";

test("01-checkArgs passes with exactly 2 positional args", () => {
  const res = checkArgs(["https://github.com/keshavsoft/aditya.git", "adityaortho.site"]);
  assert.equal(res.ok, true);
  assert.equal(res.status, "PASS");
  assert.equal(res.step, "01");
  assert.equal(res.data.domain, "adityaortho.site");
});

test("01-checkArgs fails on missing, extra, or flag inputs", () => {
  assert.equal(checkArgs([]).ok, false);
  assert.equal(checkArgs(["https://github.com/keshavsoft/aditya.git"]).ok, false);
  assert.equal(checkArgs(["a", "b", "c"]).ok, false);
  assert.equal(checkArgs(["--force", "adityaortho.site"]).ok, false);
  assert.equal(checkArgs(["https://github.com/keshavsoft/aditya.git", "-x"]).ok, false);
});
