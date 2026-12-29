import { execFileSync } from "node:child_process";

/**
 * Check 10 — Git repo accessible (public / non-interactive)
 * Read-only: runs 'git ls-remote --exit-code -- <gitUrl> HEAD' with credential prompts disabled.
 * @param {string} gitUrl
 * @param {object} [options={}]
 * @param {Function} [options.execFile]
 * @returns {{ ok: boolean, step: string, name: string, status: "PASS"|"FAIL", message: string, data: object }}
 */
export function checkGitRepoPublic(gitUrl, { execFile = execFileSync } = {}) {
  const step = "10";
  const name = "Git repo accessible";

  try {
    const out = execFile("git", ["ls-remote", "--exit-code", "--", gitUrl, "HEAD"], {
      encoding: "utf8",
      timeout: 15000,
      stdio: ["ignore", "pipe", "pipe"],
      env: {
        ...process.env,
        GIT_TERMINAL_PROMPT: "0",
        GIT_SSH_COMMAND: "ssh -o BatchMode=yes -o StrictHostKeyChecking=accept-new"
      }
    });
    const firstLine = String(out || "").trim().split(/\r?\n/)[0] || "";
    const commit = firstLine.split(/\s+/)[0] || null;
    return {
      ok: true,
      step,
      name,
      status: "PASS",
      message: commit ? `Accessible without prompts (HEAD ${commit.slice(0, 7)}).` : "Accessible without prompts.",
      data: { gitUrl, commit }
    };
  } catch (err) {
    if (err && err.code === "ENOENT") {
      return {
        ok: false,
        step,
        name,
        status: "FAIL",
        message: "'git' binary not found in PATH.",
        data: { gitUrl, code: "GIT_NOT_FOUND" }
      };
    }

    if (err?.status === 2) {
      return {
        ok: false,
        step,
        name,
        status: "FAIL",
        message: `Repository '${gitUrl}' is reachable but empty (no HEAD commit).`,
        data: { gitUrl, code: "EMPTY_REPO" }
      };
    }

    const stderr = String(err?.stderr || err?.message || "").trim();
    if (/authentication failed|could not read username|permission denied|terminal prompts disabled|repository not found/i.test(stderr)) {
      return {
        ok: false,
        step,
        name,
        status: "FAIL",
        message: `Cannot access '${gitUrl}' without login. Confirm the repo exists and is public (or configure a deploy key/token on the server).`,
        data: { gitUrl, code: "NOT_PUBLIC_OR_NOT_FOUND" }
      };
    }

    return {
      ok: false,
      step,
      name,
      status: "FAIL",
      message: `Failed to reach '${gitUrl}': ${stderr || "unknown error"}`,
      data: { gitUrl, code: "GIT_UNREACHABLE" }
    };
  }
}

export default checkGitRepoPublic;
