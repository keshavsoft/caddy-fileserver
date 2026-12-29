import { existsSync, readFileSync } from "node:fs";
import { resolveDefaultConfigPath } from "../paths.js";

/**
 * Check 05 — Caddy config readable
 * Read-only: verifies Caddy JSON exists, parses cleanly, and has an HTTP server block (prefers :443).
 * @param {object} [options={}]
 * @param {string|null} [options.configPath]
 * @returns {{ ok: boolean, step: string, name: string, status: "PASS"|"FAIL", message: string, data: object }}
 */
export function checkCaddyConfig({ configPath = null } = {}) {
  const step = "05";
  const name = "Caddy config";
  const resolvedPath = resolveDefaultConfigPath(configPath);

  if (!existsSync(resolvedPath)) {
    return {
      ok: false,
      step,
      name,
      status: "FAIL",
      message: `Caddy config not found at '${resolvedPath}'.`,
      data: { configPath: resolvedPath }
    };
  }

  let config;
  try {
    config = JSON.parse(readFileSync(resolvedPath, "utf8"));
  } catch (err) {
    return {
      ok: false,
      step,
      name,
      status: "FAIL",
      message: `Invalid JSON at '${resolvedPath}': ${err.message}`,
      data: { configPath: resolvedPath }
    };
  }

  const servers = config?.apps?.http?.servers;
  const entries = servers && typeof servers === "object" ? Object.entries(servers) : [];
  if (entries.length === 0) {
    return {
      ok: false,
      step,
      name,
      status: "FAIL",
      message: `No HTTP server block found under apps.http.servers in '${resolvedPath}'.`,
      data: { configPath: resolvedPath }
    };
  }

  const httpsEntry = entries.find(([, s]) =>
    Array.isArray(s?.listen) && s.listen.some((p) => String(p).includes(":443"))
  );
  const targetServerKey = httpsEntry ? httpsEntry[0] : entries[0][0];

  return {
    ok: true,
    step,
    name,
    status: "PASS",
    message: `Readable JSON at '${resolvedPath}' (target server: ${targetServerKey}${httpsEntry ? ", :443" : ", no :443 listener"}).`,
    data: {
      configPath: resolvedPath,
      config,
      serverCount: entries.length,
      targetServerKey,
      hasHttpsListener: Boolean(httpsEntry)
    }
  };
}

export default checkCaddyConfig;
