import { existsSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Resolves the default Caddy JSON configuration path.
 * Prefers /etc/caddy/caddy.json on VPS, then local fallbacks.
 * @param {string} [customConfigPath]
 * @returns {string}
 */
export function resolveDefaultConfigPath(customConfigPath = null) {
  if (customConfigPath) return resolve(process.cwd(), customConfigPath);

  const vps = "/etc/caddy/caddy.json";
  const local = resolve(process.cwd(), "./caddy.json");
  const sample = resolve(process.cwd(), "./samples/caddy.sample.json");
  const parent = resolve(process.cwd(), "../caddy.json");

  if (existsSync(vps)) return vps;
  if (existsSync(local)) return local;
  if (existsSync(sample)) return sample;
  if (existsSync(parent)) return parent;
  return vps;
}

/**
 * Resolves the default document root path for a domain.
 * Uses /usr/share/<domain> on Linux VPS hosts, or ./public/<domain> locally.
 * @param {string} domain
 * @param {string} [customDocRoot]
 * @returns {string}
 */
export function resolveDefaultRootPath(domain, customDocRoot = null) {
  if (customDocRoot) return resolve(process.cwd(), customDocRoot);
  if (process.platform === "linux" || existsSync("/etc/caddy")) {
    return `/usr/share/${domain}`;
  }
  return resolve(process.cwd(), `./public/${domain}`);
}
