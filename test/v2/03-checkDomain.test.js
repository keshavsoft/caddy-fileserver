import test from "node:test";
import assert from "node:assert/strict";
import { checkDomain } from "../../src/v2/checks/03-checkDomain.js";

test("03-checkDomain normalizes optional protocol and trailing slash", () => {
  const res = checkDomain("https://AdityaOrtho.site/");
  assert.equal(res.ok, true);
  assert.equal(res.data.domain, "adityaortho.site");
});

test("03-checkDomain rejects invalid hostnames, paths, ports, wildcards, and flags", () => {
  assert.equal(checkDomain("").ok, false);
  assert.equal(checkDomain("-bad").ok, false);
  assert.equal(checkDomain("localhost").ok, false);
  assert.equal(checkDomain("*.example.com").ok, false);
  assert.equal(checkDomain("example.com/page").ok, false);
  assert.equal(checkDomain("example.com:8080").ok, false);
});
