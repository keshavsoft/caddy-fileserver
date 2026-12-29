import { execFileSync } from "node:child_process";

function probeBinary(bin, args, execFile) {
  try {
    const out = execFile(bin, args, {
      encoding: "utf8",
      timeout: 5000,
      stdio: ["ignore", "pipe", "pipe"]
    });
    const version = String(out || "").trim().split(/\r?\n/)[0] || "installed";
    return { installed: true, version };
  } catch (err) {
    return {
      installed: false,
      error: err?.code === "ENOENT" ? "not found in PATH" : String(err?.message || "unavailable")
    };
  }
}

/**
 * Check 04 — Required tools
 * Read-only: verifies 'git' is installed, and verifies 'caddy' on Linux/VPS configs.
 * @param {object} [options={}]
 * @param {boolean} [options.requireCaddy]
 * @param {Function} [options.execFile]
 * @returns {{ ok: boolean, step: string, name: string, status: "PASS"|"FAIL", message: string, data: object }}
 */
export function checkTools({
  requireCaddy = process.platform === "linux",
  execFile = execFileSync
} = {}) {
  const step = "04";
  const name = "Required tools";

  const git = probeBinary("git", ["--version"], execFile);
  const caddy = requireCaddy ? probeBinary("caddy", ["version"], execFile) : null;

  const missing = [];
  if (!git.installed) missing.push("git");
  if (requireCaddy && !caddy.installed) missing.push("caddy");

  if (missing.length > 0) {
    return {
      ok: false,
      step,
      name,
      status: "FAIL",
      message: `Missing required tool(s) in PATH: ${missing.join(", ")}.`,
      data: { git, caddy, requireCaddy }
    };
  }

  const summary = requireCaddy
    ? `git (${git.version}) and caddy (${caddy.version}) are available.`
    : `git (${git.version}) is available (caddy check skipped on non-Linux).`;

  return {
    ok: true,
    step,
    name,
    status: "PASS",
    message: summary,
    data: { git, caddy, requireCaddy }
  };
}

export default checkTools;
