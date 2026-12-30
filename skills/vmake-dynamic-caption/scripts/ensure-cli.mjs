import { spawnSync } from "node:child_process";
import { accessSync, constants, existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Keep these values aligned with every consuming Skill's cli metadata.
export const cliDependency = Object.freeze({
  package: "vmake-labs-cli",
  bin: "vmake",
  minimumVersion: "0.1.11",
});
// Packages this Skill may run; only cliDependency.package is installed or updated.
const acceptedPackages = [cliDependency.package];
const acceptsPrerelease = false;

function fail(code, message, extra = {}) {
  throw Object.assign(new Error(message), { code, extra });
}

function parseVersion(version) {
  const match = typeof version === "string"
    && /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z.-]+))?(?:\+[\w.-]+)?$/.exec(version);
  return match ? { core: match.slice(1, 4).map(BigInt), suffix: match[4] } : undefined;
}

/** Version order; undefined for unparsable input or two different suffixed builds of one release. */
export function compareVersions(left, right) {
  const a = parseVersion(left);
  const b = parseVersion(right);
  if (!a || !b) return undefined;
  for (let i = 0; i < 3; i++) if (a.core[i] !== b.core[i]) return a.core[i] > b.core[i] ? 1 : -1;
  if (a.suffix === b.suffix) return 0;
  if (!a.suffix || !b.suffix) return a.suffix ? -1 : 1;
  return undefined;
}

export function isStableVersion(version) {
  const parsed = parseVersion(version);
  return Boolean(parsed && !parsed.suffix);
}

export function isCompatible(version) {
  return (acceptsPrerelease || isStableVersion(version)) && compareVersions(version, cliDependency.minimumVersion) >= 0;
}

export function findExecutable(name, env = process.env, platform = process.platform) {
  const paths = env[Object.keys(env).find((key) => key.toUpperCase() === "PATH") ?? "PATH"] ?? "";
  const names = platform === "win32" ? [`${name}.cmd`, `${name}.exe`] : [name];
  for (const directory of paths.split(platform === "win32" ? ";" : ":")) {
    // Do not execute a relative/current-directory entry from PATH.
    if (!path.isAbsolute(directory)) continue;
    for (const filename of names) {
      const candidate = path.join(directory, filename);
      try {
        accessSync(candidate, platform === "win32" ? constants.F_OK : constants.X_OK);
        if (statSync(candidate).isFile()) return candidate;
      } catch { /* Try the next PATH entry. */ }
    }
  }
  return undefined;
}

export function commandEntry(executable, kind, platform = process.platform) {
  if (platform !== "win32" || !executable.toLowerCase().endsWith(".cmd")) {
    return { command: executable, args: [] };
  }
  // Invoke npm's Node entry directly: .cmd needs a shell, which is unnecessary here.
  const directory = path.dirname(realpathSync(executable));
  const relative = kind === "npm" ? "npm/bin/npm-cli.js" : `${cliDependency.package}/bin/${cliDependency.bin}.js`;
  const candidates = [path.join(directory, "node_modules", relative)];
  if (path.basename(directory) === ".bin") candidates.push(path.join(directory, "..", relative));
  const script = candidates.find((candidate) => existsSync(candidate));
  if (!script) fail("UNSUPPORTED_LAUNCHER", `Cannot locate the Node entry for ${executable}; check the npm installation layout.`);
  return { command: process.execPath, args: [script] };
}

function samePath(left, right) {
  try { return realpathSync(left) === realpathSync(right); } catch { return false; }
}

export function ensureCli({
  cliPath,
  checkOnly = false,
  env = process.env,
  platform = process.platform,
  nodeVersion = process.versions.node,
  run = spawnSync,
  log = (message) => process.stderr.write(`${message}\n`),
} = {}) {
  const [major, minor] = nodeVersion.split(".").map(Number);
  if (major < 20 || (major === 20 && minor < 3)) {
    fail("NODE_VERSION", "The CLI requires Node.js 20.3+. Prepare a compatible Node.js first; this script does not install Node.js.");
  }
  const invoke = (entry, args, timeout = 15000) => run(entry.command, [...entry.args, ...args], {
    env, encoding: "utf8", shell: false, timeout, maxBuffer: 4 * 1024 * 1024,
  });
  const succeeded = (result) => !result.error && !result.signal && result.status === 0;
  const details = (result) => String(result.error?.message || result.stderr || result.stdout || `exit code ${result.status}`).trim();
  const probe = (executable) => {
    const entry = commandEntry(executable, "cli", platform);
    const file = realpathSync(entry.args[0] ?? entry.command);
    let packageName;
    try {
      packageName = JSON.parse(readFileSync(path.resolve(path.dirname(file), "../package.json"), "utf8")).name;
    } catch { /* A standalone or legacy entry cannot prove its target package. */ }
    if (!acceptedPackages.includes(packageName)) {
      fail("CLI_TARGET_MISMATCH", `The existing entry does not belong to ${cliDependency.package}: ${executable}. Install the package in a separate directory and pass it with --cli; another CLI is never overwritten.`);
    }
    const result = invoke(entry, ["--version"]);
    if (!succeeded(result)) fail("CLI_UNUSABLE", `The CLI cannot run: ${executable}; ${details(result)}`);
    return { executable, entry, packageName, version: result.stdout.trim() };
  };
  const verify = (entry) => {
    const help = invoke(entry, ["--help"]);
    if (!succeeded(help)) fail("CLI_UNUSABLE", `The CLI help check failed: ${details(help)}`);
    return {};
  };
  const accept = (found, status, extra = {}) => {
    if (!isCompatible(found.version)) {
      fail("CLI_INCOMPATIBLE", `The existing CLI version ${found.version} is not a stable release >=${cliDependency.minimumVersion}: ${found.executable}.`, extra);
    }
    return { ok: true, status, version: found.version, ...verify(found.entry), entry: found.entry, ...extra };
  };

  // A user-specified entry is verified as-is: no registry query, install or update.
  if (cliPath) {
    if (!path.isAbsolute(cliPath) || !existsSync(cliPath)) fail("CLI_PATH", "--cli must name an existing absolute CLI path.");
    return accept(probe(cliPath), "ready");
  }

  const resolveNpm = () => {
    const npmPath = findExecutable("npm", env, platform);
    if (!npmPath) fail("NPM_MISSING", "npm was not found. Prepare Node.js and npm, then run this script again.");
    const npm = commandEntry(npmPath, "npm", platform);
    const npmVersion = invoke(npm, ["--version"]);
    if (!succeeded(npmVersion)) fail("NPM_UNUSABLE", `npm cannot run: ${details(npmVersion)}`);
    const prefixResult = invoke(npm, ["prefix", "--global"]);
    if (!succeeded(prefixResult)) fail("NPM_PREFIX", `Cannot read the npm global prefix: ${details(prefixResult)}`);
    const prefix = prefixResult.stdout.trim();
    if (!path.isAbsolute(prefix)) fail("NPM_PREFIX", "npm returned a global prefix that is not an absolute path.");
    return { npm, prefix };
  };

  const existing = findExecutable(cliDependency.bin, env, platform);
  let npm;
  let prefix;
  try {
    ({ npm, prefix } = resolveNpm());
  } catch (error) {
    if (!existing) throw error;
    // npm is only needed for the update check here; a usable existing CLI is still accepted.
    return accept(probe(existing), "ready", { latest: null, warning: { code: error.code, message: `${error.message} Cannot check npm latest.` } });
  }
  const globalCli = path.join(prefix, ...(platform === "win32" ? [`${cliDependency.bin}.cmd`] : ["bin", cliDependency.bin]));

  // Use the configured npm registry so the queried version matches the install source.
  const queryLatest = () => {
    const result = invoke(npm, ["view", `${cliDependency.package}@latest`, "version", "--prefer-online"]);
    const version = succeeded(result) ? result.stdout.trim() : "";
    // The latest tag must name a stable release; anything else counts as a failed query.
    return isStableVersion(version) ? version : undefined;
  };
  const install = (version, cause) => {
    const spec = `${cliDependency.package}@${version}`;
    log(`${cause}; installing ${spec} globally with the current npm registry and prefix.`);
    const result = invoke(npm, ["install", "--global", "--include=optional", spec, "--no-fund", "--no-audit"], 180000);
    if (succeeded(result)) return undefined;
    const reason = details(result);
    const code = /EACCES|EPERM/.test(reason) ? "INSTALL_PERMISSION"
      : /E404|ETARGET/.test(reason) ? "PACKAGE_UNAVAILABLE" : "INSTALL_FAILED";
    return { code, message: `Global installation of ${spec} failed: ${reason}. sudo, registry changes, and automatic retries are not used.` };
  };
  const installed = (status, extra) => {
    if (!existsSync(globalCli)) fail("CLI_NOT_FOUND", `npm finished, but ${globalCli} was not found; check the npm prefix and bin-links settings.`);
    return accept(probe(globalCli), status, extra);
  };

  // A previous install may be usable even when the global bin directory is not on PATH.
  const current = existing ?? (existsSync(globalCli) ? globalCli : undefined);
  if (current) {
    const found = probe(current);
    const latest = queryLatest();
    if (!latest) {
      return accept(found, "ready", { latest: null, warning: { code: "LATEST_UNAVAILABLE", message: "Cannot query npm latest." } });
    }
    // Never downgrade: a lagging mirror may still report an older latest.
    const order = compareVersions(latest, found.version);
    if (order === undefined || order <= 0 || !isCompatible(latest)) return accept(found, "ready", { latest });
    const update = { from: found.version, to: latest };
    // Only replace this package's own npm global install; other prefixes and packages stay untouched.
    if (found.packageName !== cliDependency.package || !samePath(current, globalCli)) {
      return accept(found, "ready", { latest, warning: { code: "UPDATE_SKIPPED", message: `The entry is not ${cliDependency.package} in the npm global prefix (${prefix}); it was not updated to ${latest}.` } });
    }
    if (checkOnly) {
      if (isCompatible(found.version)) return accept(found, "ready", { latest, update });
      fail("CLI_UPDATE_REQUIRED", `The existing CLI version ${found.version} does not satisfy >=${cliDependency.minimumVersion}; run again without --check-only to update to ${latest}.`, { latest, update });
    }
    const failure = install(latest, `npm latest is ${latest} and the existing CLI is ${found.version}`);
    if (!failure) return installed("updated", { latest, previousVersion: found.version });
    // npm may fail after replacing files; trust only a fresh probe of the global entry.
    let fallback;
    try { fallback = existsSync(globalCli) ? probe(globalCli) : undefined; } catch { /* Report the install failure. */ }
    if (!fallback || !isCompatible(fallback.version)) fail(failure.code, failure.message);
    return accept(fallback, "ready", { latest, warning: { code: "UPDATE_FAILED", message: failure.message } });
  }

  if (checkOnly) fail("CLI_MISSING", "The CLI was not found; --check-only only checks and never installs. Decide on an installation within the user's authorization and limits, then run the setup script again.");
  const latest = queryLatest();
  if (!latest) fail("LATEST_UNAVAILABLE", "No stable npm latest is available. Check the network and npm registry.");
  if (!isCompatible(latest)) fail("CLI_INCOMPATIBLE", `npm latest ${latest} is below the required ${cliDependency.minimumVersion}.`, { latest });
  const failure = install(latest, "The CLI was not found");
  if (failure) fail(failure.code, failure.message);
  return installed("installed", { latest });
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2);
    if (args.length === 1 && args[0] === "--help") {
      console.log("Usage: node ensure-cli.mjs [--check-only | --cli <absolute path to an existing CLI>]\nBy default, prepares the CLI: installs npm latest globally when missing, updates an older npm global installation to latest, and keeps an existing CLI that meets the minimum version when the query or update fails. --check-only only checks and reports a pending version in update, without installing or updating. --cli only verifies the given entry, without querying or installing. The options are mutually exclusive. On success, prints a JSON entry for later calls as an argument array.");
    } else {
      const checkOnly = args.length === 1 && args[0] === "--check-only";
      if (args.length && !checkOnly && !(args.length === 2 && args[0] === "--cli")) fail("ARGUMENTS", "Accepts only --help, --check-only, or --cli <absolute path to an existing CLI>; options cannot be combined.");
      console.log(JSON.stringify(ensureCli({ cliPath: args[1], checkOnly })));
    }
  } catch (error) {
    console.log(JSON.stringify({ ok: false, code: error.code ?? "BOOTSTRAP_FAILED", message: error.message, ...error.extra }));
    process.exitCode = 1;
  }
}
