import test from "node:test";
import assert from "node:assert/strict";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { writeFileSync, unlinkSync, existsSync, rmSync } from "node:fs";
import {
  generateStarterHtml,
  generateStarterXml,
  resolveDefaultPaths,
  readCaddyConfig,
  buildStaticRoute,
  provisionDocumentRoot,
  findRouteIndex,
  upsertRoute,
  initStaticSite,
  checkStaticSite,
  listStaticSites
} from "../src/v1/index.js";
import { run as runV1 } from "../src/v1/cli.js";
import { run as runRoot } from "../cli.js";
import * as v2Module from "../src/v2/index.js";
import * as rootModule from "../index.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const samplePath = resolve(__dirname, "fixtures/caddy.sample.json");

test("root index.js outside src exposes highest version (v2)", () => {
  const rootKeys = Object.keys(rootModule).sort();
  const v2Keys = Object.keys(v2Module).sort();
  assert.deepEqual(rootKeys, v2Keys);
});

test("root CLI and v1 CLI export run functions", () => {
  assert.equal(typeof runRoot, "function");
  assert.equal(typeof runV1, "function");
});

test("v1: generateStarterHtml generates valid HTML containing domain name", () => {
  const html = generateStarterHtml("call.keshavsoft.com", { root: "/usr/share/call" });
  assert.ok(html.includes("call.keshavsoft.com"));
  assert.ok(html.includes("/usr/share/call"));
  assert.ok(html.includes("file_server"));
});

test("v1: generateStarterXml generates valid XML sitemap", () => {
  const xml = generateStarterXml("call.keshavsoft.com");
  assert.ok(xml.includes("<loc>https://call.keshavsoft.com/</loc>"));
  assert.ok(xml.includes("urlset"));
});

test("v1: resolveDefaultPaths returns valid paths", () => {
  const paths = resolveDefaultPaths(samplePath, "/var/www/test", "call.keshavsoft.com");
  assert.equal(paths.configPath, samplePath);
  assert.equal(paths.rootPath, resolve(process.cwd(), "/var/www/test"));
});

test("v1: readCaddyConfig parses Caddy JSON properly", () => {
  const config = readCaddyConfig(samplePath);
  assert.ok(config.apps.http.servers.srv0);
});

test("v1: buildStaticRoute returns valid Caddy AST block", () => {
  const route = buildStaticRoute("call.keshavsoft.com", "/usr/share/call");
  assert.deepEqual(route.match[0].host, ["call.keshavsoft.com"]);
  assert.equal(route.handle[0].handler, "subroute");
  const subHandle = route.handle[0].routes[0].handle;
  assert.equal(subHandle[0].handler, "vars");
  assert.equal(subHandle[0].root, "/usr/share/call");
  assert.equal(subHandle[1].handler, "file_server");
});

test("v1: provisionDocumentRoot creates directory and drops index.html", () => {
  const tempDir = resolve(__dirname, "fixtures/temp-doc-root");
  try {
    const res = provisionDocumentRoot(tempDir, "call.keshavsoft.com", { xml: true });
    assert.equal(res.rootPath, tempDir);
    assert.ok(existsSync(resolve(tempDir, "index.html")));
    assert.ok(existsSync(resolve(tempDir, "sitemap.xml")));
  } finally {
    if (existsSync(tempDir)) rmSync(tempDir, { recursive: true, force: true });
  }
});

test("v1: findRouteIndex locates existing host", () => {
  const config = readCaddyConfig(samplePath);
  const routes = config.apps.http.servers.srv0.routes;
  assert.equal(findRouteIndex(routes, "cli.keshavsoft.com"), 1);
  assert.equal(findRouteIndex(routes, "nonexistent.keshavsoft.com"), -1);
});

test("v1: upsertRoute appends new route and updates with force", () => {
  const config = readCaddyConfig(samplePath);
  const routes = config.apps.http.servers.srv0.routes;
  const newRoute = buildStaticRoute("new.keshavsoft.com", "/usr/share/new");
  assert.equal(upsertRoute(routes, "new.keshavsoft.com", newRoute), 2);
  assert.throws(() => upsertRoute(routes, "new.keshavsoft.com", newRoute, false), /already configured/);
  assert.equal(upsertRoute(routes, "new.keshavsoft.com", newRoute, true), 2);
});

test("v1: initStaticSite creates files, updates Caddy JSON and creates backup", async () => {
  const tempConfigFile = resolve(__dirname, "fixtures/caddy.temp.json");
  const tempDocRoot = resolve(__dirname, "fixtures/temp-static-root");
  writeFileSync(tempConfigFile, JSON.stringify(readCaddyConfig(samplePath), null, 2), "utf8");

  try {
    const result = await initStaticSite({
      domain: "assets.keshavsoft.com",
      root: tempDocRoot,
      configPath: tempConfigFile,
      reload: false,
      probe: false,
      xml: true
    });

    assert.equal(result.domain, "assets.keshavsoft.com");
    assert.ok(existsSync(tempDocRoot));
    assert.ok(existsSync(resolve(tempDocRoot, "index.html")));
    assert.ok(existsSync(resolve(tempDocRoot, "sitemap.xml")));
    assert.ok(result.backupFile && existsSync(result.backupFile));
    unlinkSync(result.backupFile);
  } finally {
    if (existsSync(tempConfigFile)) unlinkSync(tempConfigFile);
    if (existsSync(tempDocRoot)) rmSync(tempDocRoot, { recursive: true, force: true });
  }
});

test("v1: checkStaticSite correctly audits filesystem and Caddy route", () => {
  const res = checkStaticSite("cli.keshavsoft.com", {
    configPath: samplePath,
    root: "/usr/share/cli.keshavsoft.com"
  });
  assert.equal(res.domain, "cli.keshavsoft.com");
  assert.equal(res.caddy.exists, true);
  assert.equal(res.caddy.handler, "file_server");
  assert.equal(res.caddy.configuredRoot, "/usr/share/cli.keshavsoft.com");
});

test("v1: listStaticSites lists configured file_server routes", () => {
  const list = listStaticSites(samplePath);
  assert.ok(list.length >= 1);
  assert.equal(list[0].domain, "cli.keshavsoft.com");
  assert.equal(list[0].docRoot, "/usr/share/cli.keshavsoft.com");
});
