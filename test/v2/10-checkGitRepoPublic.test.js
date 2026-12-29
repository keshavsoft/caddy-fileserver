import test from "node:test";
import assert from "node:assert/strict";
import { checkGitRepoPublic } from "../../src/v2/checks/10-checkGitRepoPublic.js";

test("10-checkGitRepoPublic passes when ls-remote returns HEAD commit", () => {
  const res = checkGitRepoPublic("https://github.com/keshavsoft/aditya.git", {
    execFile: () => "1234567890abcdef\tHEAD\n"
  });
  assert.equal(res.ok, true);
  assert.equal(res.data.commit, "1234567890abcdef");
});

test("10-checkGitRepoPublic fails on empty repo, private/missing repo, and missing git", () => {
  const empty = checkGitRepoPublic("https://github.com/keshavsoft/empty.git", {
    execFile: () => { const e = new Error("empty"); e.status = 2; throw e; }
  });
  assert.equal(empty.ok, false);
  assert.equal(empty.data.code, "EMPTY_REPO");

  const priv = checkGitRepoPublic("https://github.com/keshavsoft/private.git", {
    execFile: () => {
      const e = new Error("auth");
      e.stderr = "fatal: could not read Username for 'https://github.com': terminal prompts disabled";
      throw e;
    }
  });
  assert.equal(priv.ok, false);
  assert.equal(priv.data.code, "NOT_PUBLIC_OR_NOT_FOUND");

  const noGit = checkGitRepoPublic("https://github.com/keshavsoft/aditya.git", {
    execFile: () => { const e = new Error("ENOENT"); e.code = "ENOENT"; throw e; }
  });
  assert.equal(noGit.ok, false);
  assert.equal(noGit.data.code, "GIT_NOT_FOUND");
});
