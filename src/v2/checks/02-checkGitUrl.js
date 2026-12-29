const SCP_GIT_URL_RE = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+:[a-zA-Z0-9._~/-]+$/;

/**
 * Check 02 — Git URL format
 * Pure validation: verifies input 1 is a valid https://, http://, ssh://, git://, or SCP-style Git URL.
 * @param {string} gitUrl
 * @returns {{ ok: boolean, step: string, name: string, status: "PASS"|"FAIL", message: string, data: object }}
 */
export function checkGitUrl(gitUrl) {
  const step = "02";
  const name = "Git URL format";

  if (typeof gitUrl !== "string" || !gitUrl.trim()) {
    return {
      ok: false,
      step,
      name,
      status: "FAIL",
      message: "Missing Git repository URL.",
      data: { gitUrl: null }
    };
  }

  const trimmed = gitUrl.trim();
  if (trimmed.startsWith("-") || /[\s\u0000-\u001f]/.test(trimmed)) {
    return {
      ok: false,
      step,
      name,
      status: "FAIL",
      message: `Invalid Git URL '${trimmed}' (cannot start with '-' or contain whitespace).`,
      data: { gitUrl: trimmed }
    };
  }

  if (SCP_GIT_URL_RE.test(trimmed)) {
    return {
      ok: true,
      step,
      name,
      status: "PASS",
      message: `Valid SSH Git URL: ${trimmed}`,
      data: { gitUrl: trimmed, protocol: "ssh-scp" }
    };
  }

  try {
    const parsed = new URL(trimmed);
    const allowed = new Set(["https:", "http:", "ssh:", "git:"]);
    if (!allowed.has(parsed.protocol) || !parsed.hostname || parsed.pathname.length <= 1) {
      return {
        ok: false,
        step,
        name,
        status: "FAIL",
        message: `Invalid Git URL '${trimmed}'. Expected https://, http://, ssh://, git://, or git@host:owner/repo.git with a repository path.`,
        data: { gitUrl: trimmed }
      };
    }

    return {
      ok: true,
      step,
      name,
      status: "PASS",
      message: `Valid Git URL: ${trimmed}`,
      data: { gitUrl: trimmed, protocol: parsed.protocol.slice(0, -1) }
    };
  } catch {
    return {
      ok: false,
      step,
      name,
      status: "FAIL",
      message: `Invalid Git URL '${trimmed}'. Expected https://, http://, ssh://, git://, or git@host:owner/repo.git.`,
      data: { gitUrl: trimmed }
    };
  }
}

export default checkGitUrl;
