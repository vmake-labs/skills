import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { installChanged } from "./install-changed.mjs";
import { validate } from "./validate-skills.mjs";

const root = join(import.meta.dirname, "..");
const skill = "skills/vmake-video-repair";
const marketplace = ".claude-plugin/marketplace.json";
const form = ".github/ISSUE_TEMPLATE/bug_report.yml";

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), "vmake-check-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const path of ["skills", ".claude-plugin", ".github", "docs", "scripts", "README.md", "LICENSE", "SECURITY.md", "CONTRIBUTING.md"]) {
    cpSync(join(root, path), join(dir, path), { recursive: true });
  }
  return dir;
}

test("published skills and feedback forms agree", t => {
  assert.ok(validate(fixture(t)).includes("vmake-video-repair"));
});

test("missing marketplace fails validation", t => {
  const dir = fixture(t);
  rmSync(join(dir, marketplace));
  assert.throws(() => validate(dir), /marketplace/);
});

for (const [label, file, from, to, error] of [
  ["malformed marketplace", marketplace, "{", "{invalid", /marketplace/],
  ["wrong marketplace name", marketplace, '"vmake-labs"', '"other"', /marketplace/],
  ["wrong plugin", marketplace, '"vmake-cli"', '"other"', /marketplace/],
  ["invalid plugin version", marketplace, /"version": "[^"]+"/, '"version": "invalid"', /marketplace/],
  ["plugin includes repository root", marketplace, '"./skills"', '"./"', /marketplace/],
  ["wrong skill path", marketplace, '"./"', '"./other"', /marketplace/],
  ["outdated plugin command", "README.md", "/plugin install vmake-cli", "/plugin install other", /plugin install/],
  ["invalid YAML", skill + "/SKILL.md", "metadata:", "metadata: [", /YAML/],
  ["mismatched name", skill + "/SKILL.md", "vmake-video-repair", "vmake-else", /name/],
  ["invalid version", skill + "/SKILL.md", /  version: .+/, "  version: bad", /version/],
  ["incompatible CLI", skill + "/SKILL.md", /  cli-compatible-range: .+/, '  cli-compatible-range: ">=99.0.0"', /CLI/],
  ["mismatched CLI minimum", skill + "/scripts/ensure-cli.mjs", /minimumVersion: "[^"]+"/, 'minimumVersion: "0.0.1"', /CLI/],
  ["pinned CLI install", "README.md", "vmake-labs-cli@latest", "vmake-labs-cli@1.0.0", /CLI install/],
  ["missing file", "README.md", "CONTRIBUTING.md", "missing.md", /link/],
  ["missing heading", skill + "/SKILL.md", "#sign-in-before-submission", "#missing", /anchor/],
  ["cross-skill link", skill + "/SKILL.md", "references/platform.md", "../vmake-image-repair/SKILL.md", /boundary/],
  ["stale dropdown", form, "vmake-video-repair", "vmake-unknown", /catalog/],
  ["duplicate fields", form, "id: stage", "id: skill", /duplicate/],
  ["explicit CLI host", skill + "/SKILL.md", "metadata:", 'metadata:\n  cli-host: "codex"', /cli-host/],
  ["invalid agent", skill + "/agents/openai.yaml", "short_description:", "other:", /metadata/],
  ["missing catalog entry", "README.md", /^\| .*vmake-video-repair.*$/m, "", /catalog/],
  ["stale skill count", "README.md", /badge\/skills-\d+-/, "badge/skills-999-", /skills badge/],
  ["stale CLI badge", "README.md", "badge/CLI-latest-", "badge/CLI-99.0.0-", /CLI badge/],
  ["changed license", "LICENSE", "MIT License", "Apache License", /license badge/],
  ["wrong license badge", "README.md", "badge/license-MIT-", "badge/license-ISC-", /license badge/],
  ["missing agent badge", "README.md", /^\[!\[Supported agent\].*$/m, "", /agent badge/],
  ["wrong feedback link", "README.md", "issues/new/choose", "issues", /feedback badge/],
  ["duplicate badge", "README.md", /^\[!\[Available skills\].*$/m, "$&\n$&", /skills badge/],
  ["extra workflow badge", "README.md", /^# .+$/m, "$&\n\n[![CI](https://github.com/example/ci/badge.svg)](https://github.com/example/ci)", /five badges/],
]) {
  test(label, t => {
    const dir = fixture(t);
    const path = join(dir, file);
    const before = readFileSync(path, "utf8");
    const after = before.replace(from, to);
    assert.notEqual(before, after);
    writeFileSync(path, after);
    assert.throws(() => validate(dir), error);
  });
}

for (const [file, content, error] of [
  [skill + "/references/unused.md", "Unused", /unreachable/],
  [".env", "example", /sensitive filename/],
  [".github/notes.md", "ghp" + "_" + "A".repeat(28), /credential/],
  ["docs/example.md", ["https://demo", "internal"].join("."), /private address/],
  ["README.md", ["CLI_ENV", "staging"].join("="), /environment/],
  ["docs/file.bin", Buffer.from([0, 1, 2]), /binary/],
  [skill + "/assets/icon.png", Buffer.from("broken-image-payload"), /PNG/],
]) {
  test("rejects " + error.source + " without printing input", t => {
    const dir = fixture(t);
    writeFileSync(join(dir, file), content);
    assert.throws(() => validate(dir), err => error.test(err.message) && !err.message.includes(String(content)));
  });
}

test("symlinks cannot bring other files into a skill", t => {
  const dir = fixture(t);
  symlinkSync("SKILL.md", join(dir, skill, "alias.md"));
  assert.throws(() => validate(dir), /symlink/);
});

test("installation checks follow skill and install changes only", t => {
  const dir = fixture(t);
  const git = (...args) => execFileSync("git", args, { cwd: dir, encoding: "utf8" }).trim();
  git("init", "-q");
  cpSync(join(root, "package.json"), join(dir, "package.json"));
  git("add", ".");
  const base = git("write-tree");
  const readme = readFileSync(join(dir, "README.md"), "utf8");
  const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));

  for (const [file, text, expected] of [
    ["README.md", readme.replace("blue.svg", "red.svg") + "\nMore details.", false],
    ["docs/github-about.json", "{}", false],
    [".github/ISSUE_TEMPLATE/bug_report.yml", "New form label", false],
    [marketplace, "{}", true],
    [".github/workflows/install-smoke-test.yml", "Updated workflow", true],
    ["README.md", readme.replace("/plugin install vmake-cli", "/plugin install other"), true],
    ["package.json", JSON.stringify({ ...pkg, scripts: { ...pkg.scripts, "smoke:claude": "node other.mjs" } }), true],
    ["scripts/install-smoke-test.mjs", "Updated installer", true],
    ["package.json", JSON.stringify({ ...pkg, private: false }), false],
    ["package.json", JSON.stringify({ scripts: { smoke: "node other.mjs" } }), true],
    ["README.md", readme.replace("-a codex -y", "-a codex"), true],
    ["README.md", readme.replace("npm install -g", "npm install"), true],
    [skill + "/SKILL.md", "Updated instructions", true],
    [skill + "/references/runtime.md", "Updated reference", true],
    [skill + "/assets/icon.png", null, true],
  ]) {
    git("read-tree", base);
    if (text === null) {
      git("update-index", "--force-remove", file);
    } else {
      writeFileSync(join(dir, file), text);
      git("add", "--", file);
    }
    const next = git("write-tree");
    assert.notEqual(next, base);
    assert.equal(installChanged(base, next, dir), expected, file);
    assert.equal(installChanged(next, base, dir), expected, file);
  }
});
