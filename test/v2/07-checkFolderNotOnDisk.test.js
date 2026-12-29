import test from "node:test";
import assert from "node:assert/strict";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdirSync, rmSync, existsSync } from "node:fs";
import { checkFolderNotOnDisk } from "../../src/v2/checks/07-checkFolderNotOnDisk.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

test("07-checkFolderNotOnDisk passes when target folder does not exist and parent is writable", () => {
  const target = resolve(__dirname, "../fixtures/v2-missing-folder");
  const res = checkFolderNotOnDisk("adityaortho.site", { rootPath: target });
  assert.equal(res.ok, true);
  assert.equal(res.data.exists, false);
});

test("07-checkFolderNotOnDisk fails when target folder already exists", () => {
  const target = resolve(__dirname, "../fixtures/v2-existing-folder");
  mkdirSync(target, { recursive: true });
  try {
    const res = checkFolderNotOnDisk("adityaortho.site", { rootPath: target });
    assert.equal(res.ok, false);
    assert.equal(res.data.exists, true);
  } finally {
    if (existsSync(target)) rmSync(target, { recursive: true, force: true });
  }
});
