import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs, stripVTControlCharacters } from "node:util";

const { values: { github, claude } } = parseArgs({
  options: { github: { type: "boolean" }, claude: { type: "boolean" } },
});
const root = process.cwd();
const names = readdirSync("skills").sort();
const source = github ? "vmake-labs/skills" : root;
const commit = github && execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const temp = mkdtempSync(join(tmpdir(), "vmake-install-"));

function run(project, ...args) {
  const cwd = join(temp, project);
  mkdirSync(cwd);
  return execFileSync("npx", ["--yes", "skills@1.12.2", "add", source, ...args], {
    cwd,
    encoding: "utf8",
    env: {
      PATH: process.env.PATH,
      HOME: temp,
      CODEX_HOME: join(temp, ".codex"),
      GIT_TERMINAL_PROMPT: "0",
      GIT_CONFIG_GLOBAL: "/dev/null",
      GIT_CONFIG_NOSYSTEM: "1",
      DISABLE_TELEMETRY: "1",
      NO_COLOR: "1",
    },
  });
}

function files(dir) {
  return readdirSync(dir, { recursive: true }).filter(file => {
    const stat = lstatSync(join(dir, file));
    assert.ok(stat.isFile() || stat.isDirectory(), `Unexpected file type in ${file}`);
    return stat.isFile();
  }).sort();
}

function verify(project, selector, expected, agent = "codex") {
  run(project, "--skill", selector, "-a", agent, "-y");
  const installed = join(temp, project, agent === "codex" ? ".agents" : ".claude", "skills");
  const lock = JSON.parse(readFileSync(join(temp, project, "skills-lock.json"), "utf8"));
  assert.deepEqual(Object.keys(lock.skills).sort(), expected);
  for (const name of expected) {
    const entry = lock.skills[name];
    assert.equal(entry.sourceType, github ? "github" : "local");
    if (github) {
      assert.equal(entry.source, source);
      assert.equal(entry.commit, commit);
      assert.equal(entry.skillPath, `skills/${name}/SKILL.md`);
    }
  }
  verifyFiles(installed, expected, agent);
}

function verifyFiles(installed, expected, label) {
  assert.deepEqual(readdirSync(installed).sort(), expected);
  let count = 0;
  for (const name of expected) {
    const original = join(root, "skills", name);
    const copy = join(installed, name);
    assert.ok(lstatSync(copy).isDirectory(), `Expected an installed copy of ${name}`);
    const paths = files(original);
    assert.deepEqual(files(copy), paths);
    for (const file of paths) {
      const matches = readFileSync(join(original, file)).equals(readFileSync(join(copy, file)));
      assert.ok(matches, `Content mismatch in ${name}/${file}`);
      count++;
    }
  }
  console.log(`Verified ${label}: ${expected.length} skill(s) and ${count} files from ${github ? source : "the checkout"}.`);
}

function verifyPlugin() {
  const plugin = (...args) => execFileSync("claude", ["plugin", ...args], {
    cwd: temp,
    encoding: "utf8",
    env: {
      PATH: process.env.PATH,
      HOME: temp,
      CLAUDE_CONFIG_DIR: join(temp, ".claude"),
      CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1",
      NO_COLOR: "1",
    },
  });
  plugin("validate", root, "--strict");
  plugin("validate", join(root, "skills"), "--strict");
  plugin("install", "vmake-cli", "--marketplace", source, "--json");
  const id = "vmake-cli@vmake-labs";
  const installed = JSON.parse(plugin("list", "--json")).find(entry => entry.id === id);
  assert.ok(installed?.enabled, `Expected ${id} to be enabled`);
  const inventory = plugin("details", id);
  for (const name of names) assert.ok(inventory.includes(name), `Missing plugin skill: ${name}`);
  verifyFiles(installed.installPath, names, id);
}

function verifyProjectInstalls() {
  const listing = stripVTControlCharacters(run("list", "--list"));
  const found = [...listing.matchAll(/^[│| ]*\s*(vmake-[a-z0-9-]+)\s*$/gm)].map(match => match[1]);
  assert.deepEqual(found.sort(), names);
  console.log(`Discovered ${names.length} skills.`);
  verify("single", "vmake-video-repair", ["vmake-video-repair"]);
  verify("all", "*", names);
  verify("claude-project", "*", names, "claude-code");
}

try {
  if (claude) verifyPlugin();
  else verifyProjectInstalls();
} finally {
  rmSync(temp, { recursive: true, force: true });
}
