# Repository checks

Use Node.js 24, npm and Git. Run these commands from the root of your checkout.

```sh
npm ci --ignore-scripts
npm run validate
npm test
```

Validation and tests work offline once dependencies are installed. Run `npm run smoke` only for changes to skills or the installation process. It fetches a pinned Skills CLI from npm. No check signs in to Vmake Labs, uploads media or runs a processing job.

## What the checks cover

- **Validate** checks the skill names, descriptions, individual versions, Codex metadata, CLI compatibility and local Markdown links, including heading anchors. Each reference must be reachable from its own `SKILL.md`. The README catalog and issue dropdowns must match the skill directories.
- **Public content** checks the working tree, including documentation, templates and workflows. It skips the root `.git` and `node_modules` directories. It rejects symlinks, sensitive filenames, common credential patterns, private addresses, development endpoints, user paths and unexpected binary content. PNG icons have a limited set of permitted chunks. Review the diff manually too. Pattern checks cannot identify every secret or inspect image pixels or Git history.
- **Tests** exercise invalid input in disposable copies of the published files.
- **Install** lists the available skills, installs the README example on its own and installs the complete set for Codex in a separate project. It compares installed files byte for byte with this checkout. Temporary projects are removed on exit.

If validation reports a potential secret, inspect the indicated file privately and follow the [security policy](../SECURITY.md). Keep local environment files outside this checkout.

## README badges and repository details

Run `npm run validate` after editing the [README](../README.md). Update its five static Shields.io badges when the catalog, CLI or license changes.

- `skills` counts the directories under `skills/`. Keep the catalog and both issue dropdowns in sync.
- `CLI` shows the version tested by every skill. It must match `cli-tested-version` and the README installation command. Each skill keeps its own content version.
- `license` uses the name on the first line of [LICENSE](../LICENSE). The agent and feedback badges point to the Codex quick start and the issue chooser.

Validation checks for one linked badge per label and verifies each value and destination offline. View run results on the [Actions page](https://github.com/vmake-labs/skills/actions).

[GitHub About settings](github-about.json) contains the proposed description, website (`homepage`) and topics. This file is a local reference. Validation and Git pushes leave the repository settings unchanged.

## GitHub Actions

[Validation](../.github/workflows/validate-skills.yml) runs on pull requests, pushes to `main` and manual runs. Manual runs stop after validation and tests.

For pull requests and pushes, the [change check](../scripts/install-changed.mjs) compares the PR against its merge base or the full push against the previous tip of `main`. It calls the [installation workflow](../.github/workflows/install-smoke-test.yml) only after validation passes and one of these changes is present.

- A file under `skills/` was added, edited, renamed or removed.
- The README commands for installing skills or the Vmake Labs CLI changed.
- The installation script (`scripts/install-smoke-test.mjs`) or the `smoke` command in `package.json` changed.

Changes limited to badges, prose, issue templates or repository details skip installation. Pull requests test the checkout. Qualifying pushes to `main` also install from GitHub and check the published commit in the lock file.

To repeat the public check locally, use a clean checkout of the current published `main` and run `npm run smoke -- --github`. A local edit under `skills/` or a different published revision can cause a mismatch. Use `npm run smoke` for unpublished changes.

[Back to the project](../README.md) · [Contributing](../CONTRIBUTING.md)
