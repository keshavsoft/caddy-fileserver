import test from "node:test";
import assert from "node:assert/strict";
import { checkDnsMatchesServer } from "../../src/v2/checks/09-checkDnsMatchesServer.js";

test("09-checkDnsMatchesServer passes on local IP match and NAT public IP match", async () => {
  const local = await checkDnsMatchesServer("adityaortho.site", ["203.0.113.10"], {
    getLocalIps: () => ["203.0.113.10"],
    getPublicIpFn: async () => { throw new Error("should not be called"); }
  });
  assert.equal(local.ok, true);
  assert.equal(local.data.matchedIp, "203.0.113.10");

  const nat = await checkDnsMatchesServer("adityaortho.site", ["203.0.113.10"], {
    getLocalIps: () => ["10.0.0.5"],
    getPublicIpFn: async () => "203.0.113.10"
  });
  assert.equal(nat.ok, true);
  assert.equal(nat.data.matchedIp, "203.0.113.10");
});

test("09-checkDnsMatchesServer fails on IP mismatch or unknown server IP", async () => {
  const mismatch = await checkDnsMatchesServer("adityaortho.site", ["198.51.100.7"], {
    getLocalIps: () => ["10.0.0.5"],
    getPublicIpFn: async () => "203.0.113.10"
  });
  assert.equal(mismatch.ok, false);
  assert.equal(mismatch.data.code, "IP_MISMATCH");

  const unknown = await checkDnsMatchesServer("adityaortho.site", ["203.0.113.10"], {
    getLocalIps: () => ["10.0.0.5"],
    getPublicIpFn: async () => null
  });
  assert.equal(unknown.ok, false);
  assert.equal(unknown.data.code, "SERVER_IP_UNKNOWN");
});
