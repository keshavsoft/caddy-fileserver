import test from "node:test";
import assert from "node:assert/strict";
import { checkDomainNotInCaddy } from "../../src/v2/checks/06-checkDomainNotInCaddy.js";

test("06-checkDomainNotInCaddy passes when domain is absent from all servers", () => {
  const cfg = {
    apps: {
      http: {
        servers: {
          srv0: { listen: [":443"], routes: [{ match: [{ host: ["other.com"] }], handle: [] }] }
        }
      }
    }
  };
  const res = checkDomainNotInCaddy("adityaortho.site", cfg);
  assert.equal(res.ok, true);
  assert.equal(res.data.exists, false);
});

test("06-checkDomainNotInCaddy fails when domain exists in a secondary server block", () => {
  const cfg = {
    apps: {
      http: {
        servers: {
          httpOnly: { listen: [":80"], routes: [] },
          srvHttps: {
            listen: [":443"],
            routes: [{ match: [{ host: ["AdityaOrtho.site"] }], handle: [{ handler: "static_response" }] }]
          }
        }
      }
    }
  };
  const res = checkDomainNotInCaddy("adityaortho.site", cfg);
  assert.equal(res.ok, false);
  assert.equal(res.data.serverKey, "srvHttps");
  assert.equal(res.data.routeIndex, 0);
  assert.equal(res.data.handler, "static_response");
});
