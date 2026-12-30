# Repository checks

Use Node.js 24, npm and Git. Run these commands from the root of your checkout.

```sh
npm ci --ignore-scripts
npm run validate
npm test
```

Validation and tests work offline once dependencies are installed. Run `npm run smoke` only for changes to skills or the installation process. It fetches a pinned Skills CLI from npm. With Claude Code on your PATH, run `npm run smoke:claude` to check the plugin marketplace. CI uses Claude Code 2.1.330. No check signs in to Vmake Labs, uploads media or runs a processing job.

## What the checks cover

- **Validate** checks the skill names, descriptions, individual versions, Codex metadata, CLI compatibility, the Claude Code [marketplace](../.claude-plugin/marketplace.json) and its README command and local Markdown links, including heading anchors. Codex and Claude Code use the same CLI package. Remove `cli-host` from older `SKILL.md` files before running `npm run validate`. Validation rejects that field and still checks the package, executable, minimum version and command IDs. Each reference must be reachable from its own `SKILL.md`. The README catalog and issue dropdowns must match the skill directories.
- **Public content** checks the working tree, including documentation, templates and workflows. It skips the root `.git` and `node_modules` directories. It rejects symlinks, sensitive filenames, common credential patterns, private addresses, development endpoints, user paths and unexpected binary content. PNG icons have a limited set of permitted chunks. Review the diff manually too. Pattern checks cannot identify every secret or inspect image pixels or Git history.
- **Tests** exercise invalid input in disposable copies of the published files.
- **Install** lists the available skills, installs the README example on its own and installs the complete set for Codex and Claude Code in separate projects. It compares installed files byte for byte with this checkout. Temporary projects are removed on exit.
- **Plugin** validates the marketplace and skills with Claude Code, installs `vmake-cli@vmake-labs` in a temporary profile, checks the component inventory and compares the cached files with `skills/`. Bump the plugin version in `.claude-plugin/marketplace.json` when shipping changes to the skills. Keep the source at `./skills` so the package excludes repository tooling.

If validation reports a potential secret, inspect the indicated file privately and follow the [security policy](../SECURITY.md). Keep local environment files outside this checkout.

## README badges and repository details

Run `npm run validate` after editing the [README](../README.md). Update its five static Shields.io badges when the catalog, CLI installation tag or license changes.

- `skills` counts the directories under `skills/`. Keep the catalog and both issue dropdowns in sync.
- `CLI` shows the npm installation tag `latest`. The README installation command uses the same tag. Each skill declares its own minimum stable CLI version in `cli-compatible-range` and the matching `minimumVersion` in `scripts/ensure-cli.mjs`. Compatible CLI releases require no skill edits.
- `license` uses the name on the first line of [LICENSE](../LICENSE). The agent and feedback badges point to the shared quick start and the issue chooser.

Validation checks for one linked badge per label and verifies each value and destination offline. View run results on the [Actions page](https://github.com/vmake-labs/skills/actions).

[GitHub About settings](github-about.json) contains the proposed description, website (`homepage`) and topics. This file is a local reference. Validation and Git pushes leave the repository settings unchanged.

## GitHub Actions

[Validation](../.github/workflows/validate-skills.yml) runs on pull requests, pushes to `main` and manual runs. Manual runs stop after validation and tests.

For pull requests and pushes, the [change check](../scripts/install-changed.mjs) compares the PR against its merge base or the full push against the previous tip of `main`. It calls the [installation workflow](../.github/workflows/install-smoke-test.yml) only after validation passes and one of these changes is present.

- A file under `skills/` or `.claude-plugin/` was added, edited, renamed or removed.
- The README commands for installing project skills, the Claude Code plugin or the Vmake Labs CLI changed.
- The installation workflow, `scripts/install-smoke-test.mjs`, or either smoke command in `package.json` changed.

Changes limited to badges, prose, issue templates or repository details skip installation. Pull requests test the checkout. Qualifying pushes to `main` also install project skills from GitHub and check the published commit in the lock file.

To repeat the public check locally, use a clean checkout of the current published `main` and run `npm run smoke -- --github`. A local edit under `skills/` or a different published revision can cause a mismatch. Use `npm run smoke` and `npm run smoke:claude` for unpublished changes.

[Back to the project](../README.md) · [Contributing](../CONTRIBUTING.md)
