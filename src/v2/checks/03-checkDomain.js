const DOMAIN_RE = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

/**
 * Check 03 — Domain format
 * Pure validation: strips optional http(s):// prefix and trailing slashes, lowercases, validates DNS hostname.
 * @param {string} domain
 * @returns {{ ok: boolean, step: string, name: string, status: "PASS"|"FAIL", message: string, data: object }}
 */
export function checkDomain(domain) {
  const step = "03";
  const name = "Domain format";

  if (typeof domain !== "string" || !domain.trim()) {
    return {
      ok: false,
      step,
      name,
      status: "FAIL",
      message: "Missing domain name.",
      data: { domain: null }
    };
  }

  const raw = domain.trim();
  if (raw.startsWith("-")) {
    return {
      ok: false,
      step,
      name,
      status: "FAIL",
      message: `Invalid domain '${raw}' (cannot start with '-').`,
      data: { raw, domain: null }
    };
  }

  const normalized = raw
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "")
    .toLowerCase();

  if (!DOMAIN_RE.test(normalized)) {
    return {
      ok: false,
      step,
      name,
      status: "FAIL",
      message: `Invalid domain '${raw}'. Expected a hostname like 'example.com' or 'app.example.com' (no paths, ports, or wildcards).`,
      data: { raw, domain: null }
    };
  }

  return {
    ok: true,
    step,
    name,
    status: "PASS",
    message: `Valid domain: ${normalized}`,
    data: { raw, domain: normalized }
  };
}

export default checkDomain;
