import { execFileSync } from "node:child_process";
import { marked } from "marked";

function installCommands(markdown) {
  const commands = [];
  marked.walkTokens(marked.lexer(markdown), token => {
    if (token.type !== "code" && token.type !== "codespan") return;
    for (const line of token.text.replace(/\\\r?\n/g, " ").split("\n")) {
      const command = line.trim().replace(/\s+/g, " ");
      const addsSkills = /\bskills(?:@\S+)? add\b/.test(command) && !command.includes("--list");
      const installsCli = /\bnpm (?:install|i)\b.*\bvmake-labs-cli\b/.test(command);
      if (addsSkills || installsCli) commands.push(command);
    }
  });
  return commands.join("\n");
}

export function installChanged(base, head, cwd = process.cwd()) {
  const git = (...args) => execFileSync("git", args, { cwd, encoding: "utf8" });
  if (/^0{40}$/.test(base)) return true; // First push to main.
  const changed = git("diff", "--name-only", "--no-renames", "-z", base, head, "--").split("\0");
  if (changed.some(file => file.startsWith("skills/") || file === "scripts/install-smoke-test.mjs")) return true;
  if (changed.includes("package.json")) {
    const smoke = ref => JSON.parse(git("show", ref + ":package.json")).scripts?.smoke;
    if (smoke(base) !== smoke(head)) return true;
  }
  return changed.includes("README.md")
    && installCommands(git("show", base + ":README.md")) !== installCommands(git("show", head + ":README.md"));
}

if (import.meta.main) {
  const [base, head] = process.argv.slice(2);
  console.log(`install=${installChanged(base, head)}`);
}
