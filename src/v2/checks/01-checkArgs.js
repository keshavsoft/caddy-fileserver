/**
 * Check 01 — Arguments
 * Pure validation: expects exactly 2 direct positional inputs: <gitUrl> <domain> (no flags).
 * @param {string[]} args
 * @returns {{ ok: boolean, step: string, name: string, status: "PASS"|"FAIL", message: string, data: object }}
 */
export function checkArgs(args = []) {
  const step = "01";
  const name = "Arguments";

  if (!Array.isArray(args) || args.length === 0) {
    return {
      ok: false,
      step,
      name,
      status: "FAIL",
      message: "Missing both inputs. Expected: <gitUrl> <domain>",
      data: { count: 0 }
    };
  }

  const flagArg = args.find((a) => typeof a === "string" && a.startsWith("-"));
  if (flagArg) {
    return {
      ok: false,
      step,
      name,
      status: "FAIL",
      message: `Flags are not supported ('${flagArg}'). Expected exactly 2 direct inputs: <gitUrl> <domain>`,
      data: { count: args.length, flagArg }
    };
  }

  if (args.length !== 2) {
    return {
      ok: false,
      step,
      name,
      status: "FAIL",
      message: `Expected exactly 2 inputs (<gitUrl> <domain>), received ${args.length}.`,
      data: { count: args.length }
    };
  }

  const [gitUrl, domain] = args;
  return {
    ok: true,
    step,
    name,
    status: "PASS",
    message: "Received 2 direct inputs (<gitUrl> <domain>).",
    data: { gitUrl, domain }
  };
}

export default checkArgs;
