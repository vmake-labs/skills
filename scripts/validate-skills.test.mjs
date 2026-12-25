import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { validate } from "./validate-skills.mjs";

const root = join(import.meta.dirname, "..");
const skill = "skills/vmake-video-repair";
const form = ".github/ISSUE_TEMPLATE/bug_report.yml";

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), "vmake-check-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const path of ["skills", ".github", "docs", "README.md", "LICENSE", "SECURITY.md", "CONTRIBUTING.md"]) {
    cpSync(join(root, path), join(dir, path), { recursive: true });
  }
  return dir;
}

test("published skills and feedback forms agree", t => {
  assert.ok(validate(fixture(t)).includes("vmake-video-repair"));
});

for (const [label, file, from, to, error] of [
  ["invalid YAML", skill + "/SKILL.md", "metadata:", "metadata: [", /YAML/],
  ["mismatched name", skill + "/SKILL.md", "vmake-video-repair", "vmake-else", /name/],
  ["invalid version", skill + "/SKILL.md", /  version: .+/, "  version: bad", /version/],
  ["incompatible CLI", skill + "/SKILL.md", /  cli-compatible-range: .+/, '  cli-compatible-range: ">=99"', /CLI/],
  ["missing file", "README.md", "CONTRIBUTING.md", "missing.md", /link/],
  ["missing heading", skill + "/SKILL.md", "#sign-in-before-submission", "#missing", /anchor/],
  ["cross-skill link", skill + "/SKILL.md", "references/platform.md", "../vmake-image-repair/SKILL.md", /boundary/],
  ["stale dropdown", form, "vmake-video-repair", "vmake-unknown", /catalog/],
  ["duplicate fields", form, "id: stage", "id: skill", /duplicate/],
  ["invalid CLI host", skill + "/SKILL.md", 'cli-host: "codex"', 'cli-host: "other"', /CLI/],
  ["invalid agent", skill + "/agents/openai.yaml", "short_description:", "other:", /metadata/],
  ["missing catalog entry", "README.md", /^\| .*vmake-video-repair.*$/m, "", /catalog/],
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
