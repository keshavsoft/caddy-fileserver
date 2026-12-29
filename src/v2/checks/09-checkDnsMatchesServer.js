import { networkInterfaces } from "node:os";

/**
 * Returns true if an IPv4 or IPv6 address belongs to a private/link-local range.
 * @param {string} ip
 * @returns {boolean}
 */
export function isPrivateIp(ip) {
  if (!ip || typeof ip !== "string") return true;
  if (ip === "127.0.0.1" || ip === "::1") return true;
  if (/^10\./.test(ip)) return true;
  if (/^192\.168\./.test(ip)) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)) return true;
  if (/^169\.254\./.test(ip)) return true;
  if (/^(fc|fd|fe80)/i.test(ip)) return true;
  return false;
}

/**
 * Returns non-internal IP addresses assigned to local network interfaces.
 * @returns {string[]}
 */
export function getLocalInterfaceIps() {
  const ips = [];
  for (const entries of Object.values(networkInterfaces())) {
    for (const entry of entries || []) {
      if (!entry.internal && entry.address) ips.push(entry.address);
    }
  }
  return [...new Set(ips)];
}

/**
 * Best-effort lookup of this server's public IPv4 address (handles NAT VPS hosts).
 * @param {object} [options={}]
 * @param {Function} [options.fetchFn]
 * @returns {Promise<string|null>}
 */
export async function getPublicIp({ fetchFn = globalThis.fetch } = {}) {
  if (typeof fetchFn !== "function") return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetchFn("https://api.ipify.org?format=json", { signal: controller.signal });
    if (!res.ok) return null;
    const data = await res.json();
    return typeof data?.ip === "string" && data.ip.trim() ? data.ip.trim() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Check 09 — DNS points to this server
 * Read-only: compares resolved DNS records against local non-internal IPs, falling back to public IP lookup.
 * @param {string} domain
 * @param {string[]} dnsRecords
 * @param {object} [options={}]
 * @param {Function} [options.getLocalIps]
 * @param {Function} [options.getPublicIpFn]
 * @returns {Promise<{ ok: boolean, step: string, name: string, status: "PASS"|"FAIL", message: string, data: object }>}
 */
export async function checkDnsMatchesServer(
  domain,
  dnsRecords,
  { getLocalIps = getLocalInterfaceIps, getPublicIpFn = getPublicIp } = {}
) {
  const step = "09";
  const name = "DNS matches server IP";
  const records = Array.isArray(dnsRecords) ? dnsRecords : [];

  if (records.length === 0) {
    return {
      ok: false,
      step,
      name,
      status: "FAIL",
      message: `No DNS records supplied for '${domain}'.`,
      data: { domain, records: [], serverIps: [], matchedIp: null }
    };
  }

  const localIps = getLocalIps() || [];
  let serverIps = [...localIps];
  let matchedIp = records.find((ip) => serverIps.includes(ip)) || null;

  if (!matchedIp) {
    const publicIp = await getPublicIpFn();
    if (publicIp && !serverIps.includes(publicIp)) {
      serverIps.push(publicIp);
    }
    matchedIp = records.find((ip) => serverIps.includes(ip)) || null;
  }

  const publicServerIps = serverIps.filter((ip) => !isPrivateIp(ip));

  if (matchedIp) {
    return {
      ok: true,
      step,
      name,
      status: "PASS",
      message: `'${domain}' routes to ${matchedIp} (matches this server).`,
      data: { domain, records, serverIps: publicServerIps.length ? publicServerIps : serverIps, matchedIp }
    };
  }

  if (publicServerIps.length === 0) {
    return {
      ok: false,
      step,
      name,
      status: "FAIL",
      message: `Could not determine this server's public IP to verify '${domain}' [${records.join(", ")}].`,
      data: { domain, code: "SERVER_IP_UNKNOWN", records, serverIps: [], matchedIp: null }
    };
  }

  return {
    ok: false,
    step,
    name,
    status: "FAIL",
    message: `DNS points to [${records.join(", ")}], but this server's IP is [${publicServerIps.join(", ")}].`,
    data: { domain, code: "IP_MISMATCH", records, serverIps: publicServerIps, matchedIp: null }
  };
}

export default checkDnsMatchesServer;
