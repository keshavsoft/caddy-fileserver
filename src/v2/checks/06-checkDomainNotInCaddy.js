function detectHandler(route) {
  let handler = "unknown";
  for (const h of route?.handle || []) {
    if (h.handler === "subroute") {
      for (const sub of h.routes || []) {
        for (const subH of sub.handle || []) {
          if (subH.handler === "file_server") return "file_server";
          if (subH.handler === "reverse_proxy") return "reverse_proxy";
          if (subH.handler === "static_response" && handler === "unknown") handler = "static_response";
        }
      }
    } else if (h.handler) {
      handler = h.handler;
    }
  }
  return handler;
}

/**
 * Check 06 — Domain not already in Caddy
 * Read-only: scans every server block in Caddy JSON for the normalized domain (case-insensitive).
 * @param {string} domain
 * @param {object} config - Parsed Caddy JSON object from checkCaddyConfig
 * @returns {{ ok: boolean, step: string, name: string, status: "PASS"|"FAIL", message: string, data: object }}
 */
export function checkDomainNotInCaddy(domain, config) {
  const step = "06";
  const name = "Domain not in Caddy";
  const target = String(domain || "").trim().toLowerCase();
  const servers = config?.apps?.http?.servers || {};

  for (const [serverKey, srv] of Object.entries(servers)) {
    const routes = Array.isArray(srv?.routes) ? srv.routes : [];
    for (let i = 0; i < routes.length; i++) {
      const route = routes[i];
      const matches = (route.match || []).some(
        (m) => Array.isArray(m.host) && m.host.some((h) => String(h).toLowerCase() === target)
      );
      if (matches) {
        const handler = detectHandler(route);
        return {
          ok: false,
          step,
          name,
          status: "FAIL",
          message: `Domain '${target}' already exists in Caddy at ${serverKey} / route[${i}] (${handler}).`,
          data: { domain: target, exists: true, serverKey, routeIndex: i, handler }
        };
      }
    }
  }

  return {
    ok: true,
    step,
    name,
    status: "PASS",
    message: `Domain '${target}' is not configured in any Caddy server block.`,
    data: { domain: target, exists: false }
  };
}

export default checkDomainNotInCaddy;
