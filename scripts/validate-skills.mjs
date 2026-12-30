import { posix as path } from "node:path";
import { readdirSync } from "node:fs";
import GithubSlugger from "github-slugger";
import { marked } from "marked";
import semver from "semver";
import { parse } from "yaml";
import { publicFiles } from "./public-files.mjs";

function check(condition, message) {
  if (!condition) throw new Error(message);
}

function yaml(file, text) {
  try {
    return parse(text, { maxAliasCount: 0 });
  } catch {
    throw new Error(`${file}: invalid YAML`);
  }
}

function checkSkill(files, name) {
  const dir = `skills/${name}`;
  const file = dir + "/SKILL.md";
  const match = files.get(file)?.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  check(match && match[2].trim(), `${file}: missing frontmatter or instructions`);
  const data = yaml(file, match[1]);
  check(data?.name === name && /^vmake-[a-z0-9]+(-[a-z0-9]+)*$/.test(name), `${file}: invalid skill name`);
  check(typeof data.description === "string" && data.description.trim() && data.description.length <= 1024,
    `${file}: invalid description`);
  const meta = data.metadata;
  check(semver.valid(meta?.version), `${file}: invalid skill version`);
  check(!Object.hasOwn(meta, "cli-host"), `${file}: remove cli-host from shared skill metadata`);
  check(meta["cli-package"] === "vmake-labs-cli" && meta["cli-bin"] === "vmake"
    && typeof meta["cli-command-ids"] === "string"
    && /^[a-z0-9-]+(,[a-z0-9-]+)*$/.test(meta["cli-command-ids"]), `${file}: invalid CLI metadata`);
  const setup = files.get(dir + "/scripts/ensure-cli.mjs");
  const minimum = setup?.match(/^\s+minimumVersion: "([^"]+)",$/m)?.[1];
  check(minimum && semver.valid(minimum) === minimum && !semver.prerelease(minimum)
    && meta["cli-compatible-range"] === `>=${minimum}`, `${file}: incompatible CLI minimum or range`);
  const agent = dir + "/agents/openai.yaml";
  const ui = yaml(agent, files.get(agent))?.interface;
  check(ui?.display_name?.trim() && ui.short_description?.trim(), `${agent}: missing display metadata`);
  check(files.has(dir + "/assets/icon.png"), `${dir}: missing icon`);
}

function checkLinks(files) {
  const docs = new Map();
  const badges = [];
  for (const [file, text] of files) {
    if (!file.endsWith(".md")) continue;
    const slugger = new GithubSlugger();
    const headings = new Set();
    const links = [];
    marked.walkTokens(marked.lexer(text), token => {
      if (token.type === "heading") headings.add(slugger.slug(token.text));
      if (file === "README.md" && token.type === "link" && token.tokens?.[0]?.type === "image") {
        badges.push({ src: token.tokens[0].href, target: token.href });
      }
      if (!["link", "image"].includes(token.type) || /^(https?:|mailto:)/i.test(token.href)) return;
      const [url, hash] = token.href.split("#");
      const relative = decodeURIComponent(url.split("?")[0]);
      const dest = relative ? path.join(path.dirname(file), relative) : file;
      const scope = file.match(/^skills\/[^/]+\//)?.[0];
      check(!scope || dest.startsWith(scope), `${file}: link crosses skill boundary`);
      check(!path.isAbsolute(relative) && files.has(dest), `${file}: broken local link to ${dest}`);
      links.push({ dest, hash });
    });
    docs.set(file, { headings, links });
  }
  for (const [file, { links }] of docs) {
    for (const { dest, hash } of links) {
      check(!hash || docs.get(dest)?.headings.has(decodeURIComponent(hash)), `${file}: missing anchor in ${dest}`);
    }
  }

  const reached = new Set([...docs.keys()].filter(file => /^skills\/[^/]+\/SKILL\.md$/.test(file)));
  for (const file of reached) {
    for (const { dest } of docs.get(file)?.links ?? []) reached.add(dest);
  }
  for (const file of files.keys()) {
    if (/^skills\/[^/]+\/references\//.test(file)) check(reached.has(file), `${file}: unreachable reference`);
  }
  const catalog = docs.get("README.md").links.flatMap(({ dest }) => dest.match(/^skills\/([^/]+)\/SKILL\.md$/)?.[1] ?? []);
  return { catalog, badges };
}

function checkBadges(badges, license, count) {
  const id = license?.match(/^(\S+) License\r?\n/)?.[1];
  check(id, "LICENSE: expected a license name on the first line");
  const expected = [
    ["license", id, "LICENSE"],
    ["CLI", "latest", "https://www.npmjs.com/package/vmake-labs-cli"],
    ["skills", count, "#choose-a-skill"],
    ["agent", "Codex%20%2B%20Claude%20Code", "#quick-start"],
    ["feedback", "Issues", "https://github.com/vmake-labs/skills/issues/new/choose"],
  ];
  for (const [label, value, target] of expected) {
    const prefix = `https://img.shields.io/badge/${label}-`;
    const matches = badges.filter(badge => badge.src.startsWith(prefix));
    check(matches.length === 1 && matches[0].src.startsWith(`${prefix}${value}-`) && matches[0].target === target,
      `README.md: expected one ${label} badge showing ${value} and linking to ${target}`);
  }
  const statusBadges = badges.filter(({ src }) => src.startsWith("https://img.shields.io/") || src.includes("/badge.svg"));
  check(statusBadges.length === expected.length, "README.md: keep only the five badges for license, CLI, skills, agent and feedback");
}

function checkMarketplace(files, readme) {
  const file = ".claude-plugin/marketplace.json";
  check(files.has(file), `${file}: missing marketplace`);
  let market;
  try {
    market = JSON.parse(files.get(file));
  } catch {
    throw new Error(`${file}: invalid JSON`);
  }
  check(market?.name === "vmake-labs" && market.owner?.name === "Vmake Labs",
    `${file}: invalid marketplace identity`);
  const plugin = Array.isArray(market.plugins) && market.plugins.find(entry => entry?.name === "vmake-cli");
  check(plugin && semver.valid(plugin.version), `${file}: missing vmake-cli or invalid version`);
  check(plugin.source === "./skills" && Array.isArray(plugin.skills)
    && plugin.skills.length === 1 && plugin.skills[0] === "./",
    `${file}: vmake-cli must load all skills from ./skills only`);
  check(readme.includes(`/plugin install ${plugin.name} --marketplace vmake-labs/skills`),
    "README.md: missing /plugin install command");
}

function checkForms(files, catalog) {
  const dir = ".github/ISSUE_TEMPLATE/";
  const config = yaml(dir + "config.yml", files.get(dir + "config.yml"));
  check(config?.blank_issues_enabled === false && config.contact_links?.length
    && config.contact_links.every(c => c.name && c.about && c.url?.startsWith("https://")),
    "Invalid issue chooser configuration");
  for (const form of ["bug_report", "feature_request", "new_skill_request"]) {
    const file = dir + form + ".yml";
    const data = yaml(file, files.get(file));
    check(data?.name && data.description && Array.isArray(data.body) && data.body.length, `${file}: incomplete form`);
    const ids = new Set();
    for (const field of data.body) {
      if (field.type === "markdown") {
        check(field.attributes?.value, `${file}: missing instructions`);
        continue;
      }
      check(field.id && !ids.has(field.id) && field.attributes?.label, `${file}: duplicate or missing field`);
      ids.add(field.id);
    }
    if (form === "new_skill_request") continue;
    const field = data.body.find(item => item.id === "skill");
    const names = field?.attributes.options?.filter(item => item.startsWith("vmake-"));
    check(field?.type === "dropdown" && field.validations?.required && names?.sort().join() === catalog,
      `${file}: stale skill catalog or optional skill field`);
  }
}

export function validate(root) {
  const files = publicFiles(root);
  const names = readdirSync(path.join(root, "skills")).sort();
  const readme = files.get("README.md");
  check(readme?.includes("npm install -g --include=optional vmake-labs-cli@latest"), "README.md: expected CLI install using latest");
  check(names.length, "No skills found");
  for (const name of names) checkSkill(files, name);
  const catalog = names.join();
  const links = checkLinks(files);
  check(links.catalog.sort().join() === catalog, "README.md: stale skill catalog");
  checkBadges(links.badges, files.get("LICENSE"), names.length);
  checkMarketplace(files, readme);
  checkForms(files, catalog);
  return names;
}

if (import.meta.main) {
  try {
    console.log(`Validated ${validate(process.cwd()).length} skills, marketplace, badges, links, issue forms and public files.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
