import test from "node:test";
import assert from "node:assert/strict";
import { checkDnsResolves } from "../../src/v2/checks/08-checkDnsResolves.js";

test("08-checkDnsResolves passes on IPv4 A record and falls back to IPv6 AAAA", async () => {
  const v4 = await checkDnsResolves("adityaortho.site", {
    dnsResolve4: async () => ["203.0.113.10"],
    dnsResolve6: async () => { throw new Error("unused"); }
  });
  assert.equal(v4.ok, true);
  assert.deepEqual(v4.data.records, ["203.0.113.10"]);

  const v6 = await checkDnsResolves("adityaortho.site", {
    dnsResolve4: async () => { const e = new Error("ENODATA"); e.code = "ENODATA"; throw e; },
    dnsResolve6: async () => ["2001:db8::1"]
  });
  assert.equal(v6.ok, true);
  assert.deepEqual(v6.data.records, ["2001:db8::1"]);
});

test("08-checkDnsResolves fails clearly on NXDOMAIN", async () => {
  const res = await checkDnsResolves("adityaortho.site", {
    dnsResolve4: async () => { const e = new Error("ENOTFOUND"); e.code = "ENOTFOUND"; throw e; },
    dnsResolve6: async () => { const e = new Error("ENOTFOUND"); e.code = "ENOTFOUND"; throw e; }
  });
  assert.equal(res.ok, false);
  assert.equal(res.data.code, "NXDOMAIN");
});
