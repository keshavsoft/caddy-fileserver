import { resolve4, resolve6 } from "node:dns/promises";

/**
 * Check 08 — DNS resolves
 * Read-only: queries A records (with AAAA fallback) for the domain.
 * @param {string} domain
 * @param {object} [options={}]
 * @param {Function} [options.dnsResolve4]
 * @param {Function} [options.dnsResolve6]
 * @returns {Promise<{ ok: boolean, step: string, name: string, status: "PASS"|"FAIL", message: string, data: object }>}
 */
export async function checkDnsResolves(
  domain,
  { dnsResolve4 = resolve4, dnsResolve6 = resolve6 } = {}
) {
  const step = "08";
  const name = "DNS resolves";
  let ipv4 = [];
  let ipv6 = [];
  let errorCode = null;

  try {
    ipv4 = await dnsResolve4(domain);
  } catch (err) {
    errorCode = err?.code || "DNS_ERROR";
  }

  if (ipv4.length === 0) {
    try {
      ipv6 = await dnsResolve6(domain);
    } catch (err) {
      if (!errorCode) errorCode = err?.code || "DNS_ERROR";
    }
  }

  const records = [...new Set([...ipv4, ...ipv6])];
  if (records.length === 0) {
    const code = errorCode === "ENOTFOUND" ? "NXDOMAIN" : errorCode || "NO_RECORDS";
    return {
      ok: false,
      step,
      name,
      status: "FAIL",
      message: `DNS lookup failed (${code}) for '${domain}'. Add an A record pointing to this server's IP.`,
      data: { domain, code, records: [] }
    };
  }

  return {
    ok: true,
    step,
    name,
    status: "PASS",
    message: `'${domain}' resolves to [${records.join(", ")}].`,
    data: { domain, records, ipv4, ipv6 }
  };
}

export default checkDnsResolves;
