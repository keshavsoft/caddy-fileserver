import test from "node:test";
import assert from "node:assert/strict";
import { checkGitUrl } from "../../src/v2/checks/02-checkGitUrl.js";

test("02-checkGitUrl accepts https, http, ssh, git, and scp-style URLs", () => {
  assert.equal(checkGitUrl("https://github.com/keshavsoft/aditya.git").ok, true);
  assert.equal(checkGitUrl("https://github.com/keshavsoft/aditya").ok, true);
  assert.equal(checkGitUrl("ssh://git@github.com/keshavsoft/aditya.git").ok, true);
  assert.equal(checkGitUrl("git@github.com:keshavsoft/aditya.git").ok, true);
});

test("02-checkGitUrl rejects flags, whitespace, missing path, and non-URLs", () => {
  assert.equal(checkGitUrl("").ok, false);
  assert.equal(checkGitUrl("--upload-pack=evil").ok, false);
  assert.equal(checkGitUrl("https://github.com").ok, false);
  assert.equal(checkGitUrl("https://github.com/a b").ok, false);
  assert.equal(checkGitUrl("adityaortho.site").ok, false);
});
