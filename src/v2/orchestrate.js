import { checkArgs } from "./checks/01-checkArgs.js";
import { checkGitUrl } from "./checks/02-checkGitUrl.js";
import { checkDomain } from "./checks/03-checkDomain.js";
import { checkTools } from "./checks/04-checkTools.js";
import { checkCaddyConfig } from "./checks/05-checkCaddyConfig.js";
import { checkDomainNotInCaddy } from "./checks/06-checkDomainNotInCaddy.js";
import { checkFolderNotOnDisk } from "./checks/07-checkFolderNotOnDisk.js";
import { checkDnsResolves } from "./checks/08-checkDnsResolves.js";
import { checkDnsMatchesServer } from "./checks/09-checkDnsMatchesServer.js";
import { checkGitRepoPublic } from "./checks/10-checkGitRepoPublic.js";

function makeSkip(step, name, message) {
  return { ok: false, step, name, status: "SKIP", message, data: {} };
}

function formatLine(result) {
  const icon = result.status === "PASS" ? "✅" : result.status === "FAIL" ? "❌" : "⏭️";
  return `[${result.step}/10] ${icon} ${result.status.padEnd(4)}  ${result.name.padEnd(22)} ${result.message}`;
}

/**
 * Orchestrates all 10 read-only pre-flight checks in order.
 * Makes ZERO changes to disk, Git, or Caddy.
 *
 * @param {string[]} args - Positional CLI args: [<gitUrl>, <domain>]
 * @param {object} [options={}]
 * @param {Function} [options.log] - Line logger (defaults to console.log; pass () => {} to silence)
 * @param {string|null} [options.configPath] - Override Caddy JSON path
 * @param {string|null} [options.rootPath] - Override document root path
 * @param {boolean} [options.requireCaddy] - Override whether caddy binary is required
 * @param {object} [options.deps] - Optional injectable adapters for testing
 * @returns {Promise<{ ok: boolean, summary: { passed: number, failed: number, skipped: number, total: number }, results: Array<object> }>}
 */
export async function orchestrate(
  args = [],
  {
    log = console.log,
    configPath = null,
    rootPath = null,
    requireCaddy = process.platform === "linux",
    deps = {}
  } = {}
) {
  const results = [];
  const record = (res) => {
    results.push(res);
    if (typeof log === "function") log(formatLine(res));
    return res;
  };

  // 01. Arguments
  const r01 = record(checkArgs(args));

  // 02. Git URL format
  const r02 = r01.ok
    ? record(checkGitUrl(r01.data.gitUrl))
    : record(makeSkip("02", "Git URL format", "Skipped (arguments check failed)."));

  // 03. Domain format
  const r03 = r01.ok
    ? record(checkDomain(r01.data.domain))
    : record(makeSkip("03", "Domain format", "Skipped (arguments check failed)."));

  // 04. Required tools
  const r04 = record(checkTools({ requireCaddy, execFile: deps.execFile }));

  // 05. Caddy config readable
  const r05 = record(checkCaddyConfig({ configPath }));

  // 06. Domain not in Caddy
  const r06 =
    r03.ok && r05.ok
      ? record(checkDomainNotInCaddy(r03.data.domain, r05.data.config))
      : record(
          makeSkip(
            "06",
            "Domain not in Caddy",
            !r03.ok ? "Skipped (domain invalid)." : "Skipped (Caddy config unreadable)."
          )
        );

  // 07. Folder not on disk
  const r07 = r03.ok
    ? record(checkFolderNotOnDisk(r03.data.domain, { rootPath }))
    : record(makeSkip("07", "Folder not on disk", "Skipped (domain invalid)."));

  // 08. DNS resolves
  const r08 = r03.ok
    ? record(
        await checkDnsResolves(r03.data.domain, {
          dnsResolve4: deps.dnsResolve4,
          dnsResolve6: deps.dnsResolve6
        })
      )
    : record(makeSkip("08", "DNS resolves", "Skipped (domain invalid)."));

  // 09. DNS matches server IP
  const r09 = r08.ok
    ? record(
        await checkDnsMatchesServer(r03.data.domain, r08.data.records, {
          getLocalIps: deps.getLocalIps,
          getPublicIpFn: deps.getPublicIpFn
        })
      )
    : record(makeSkip("09", "DNS matches server IP", "Skipped (DNS did not resolve)."));

  // 10. Git repo accessible
  const r10 =
    r02.ok && r04.data?.git?.installed
      ? record(checkGitRepoPublic(r02.data.gitUrl, { execFile: deps.execFile }))
      : record(
          makeSkip(
            "10",
            "Git repo accessible",
            !r02.ok ? "Skipped (Git URL invalid)." : "Skipped (git binary not installed)."
          )
        );

  const passed = results.filter((r) => r.status === "PASS").length;
  const failed = results.filter((r) => r.status === "FAIL").length;
  const skipped = results.filter((r) => r.status === "SKIP").length;
  const ok = failed === 0 && skipped === 0;

  return {
    ok,
    summary: { passed, failed, skipped, total: results.length },
    results,
    inputs: {
      gitUrl: r02.ok ? r02.data.gitUrl : null,
      domain: r03.ok ? r03.data.domain : null,
      configPath: r05.data?.configPath || null,
      rootPath: r07.data?.rootPath || null
    }
  };
}

export default orchestrate;
