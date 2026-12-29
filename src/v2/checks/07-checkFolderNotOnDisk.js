import { accessSync, constants, existsSync } from "node:fs";
import { dirname } from "node:path";
import { resolveDefaultRootPath } from "../paths.js";

/**
 * Check 07 — Folder not on disk
 * Read-only: verifies target folder does not already exist and parent directory is writable.
 * @param {string} domain
 * @param {object} [options={}]
 * @param {string|null} [options.rootPath]
 * @returns {{ ok: boolean, step: string, name: string, status: "PASS"|"FAIL", message: string, data: object }}
 */
export function checkFolderNotOnDisk(domain, { rootPath = null } = {}) {
  const step = "07";
  const name = "Folder not on disk";
  const targetPath = resolveDefaultRootPath(domain, rootPath);

  if (existsSync(targetPath)) {
    return {
      ok: false,
      step,
      name,
      status: "FAIL",
      message: `Target folder already exists on disk: '${targetPath}'.`,
      data: { rootPath: targetPath, exists: true }
    };
  }

  let checkDir = dirname(targetPath);
  const parentExists = existsSync(checkDir);

  if (!parentExists) {
    if (process.platform === "linux") {
      return {
        ok: false,
        step,
        name,
        status: "FAIL",
        message: `Parent directory does not exist: '${checkDir}'.`,
        data: { rootPath: targetPath, exists: false, parentDir: checkDir, parentExists: false }
      };
    }

    // On non-Linux dev machines, walk up to the nearest existing ancestor to check writability.
    while (!existsSync(checkDir) && dirname(checkDir) !== checkDir) {
      checkDir = dirname(checkDir);
    }
  }

  try {
    accessSync(checkDir, constants.W_OK);
  } catch {
    return {
      ok: false,
      step,
      name,
      status: "FAIL",
      message: `Directory '${checkDir}' is not writable by the current user.`,
      data: { rootPath: targetPath, exists: false, parentDir: checkDir, writable: false }
    };
  }

  const note = parentExists ? "" : ` (ancestor '${checkDir}' is writable)`;
  return {
    ok: true,
    step,
    name,
    status: "PASS",
    message: `Folder '${targetPath}' does not exist and target location is writable${note}.`,
    data: { rootPath: targetPath, exists: false, parentDir: checkDir, parentExists, writable: true }
  };
}

export default checkFolderNotOnDisk;
