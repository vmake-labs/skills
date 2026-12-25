# Repository checks

Use Node.js 24, npm and Git. Run these commands from the root of your checkout.

```sh
npm ci --ignore-scripts
npm run validate
npm test
npm run smoke
```

Validation and tests work offline once dependencies are installed. The installation check uses npm to fetch a pinned Skills CLI. No command signs in to Vmake, uploads media or runs a processing job.

## What the checks cover

- **Validate** checks the skill names, descriptions, individual versions, Codex metadata, CLI compatibility and local Markdown links, including heading anchors. Each reference must be reachable from its own `SKILL.md`. The README catalog and issue dropdowns must match the skill directories.
- **Public content** checks the working tree, including documentation, templates and workflows. It skips the root `.git` and `node_modules` directories. It rejects symlinks, sensitive filenames, common credential patterns, private addresses, development endpoints, user paths and unexpected binary content. PNG icons have a limited set of permitted chunks. Review the diff manually too. Pattern checks cannot identify every secret or inspect image pixels or Git history.
- **Tests** exercise invalid input in disposable copies of the published files.
- **Install** lists the available skills, installs the README example on its own and installs the complete set for Codex in a separate project. It compares installed files byte for byte with this checkout. Temporary projects are removed on exit.

If validation reports a potential secret, inspect the indicated file privately and follow the [security policy](../SECURITY.md). Keep local environment files outside this checkout.

## GitHub Actions

[Validation](../.github/workflows/validate-skills.yml) and the [installation check](../.github/workflows/install-smoke-test.yml) run for pull requests, pushes to `main` and manual runs. Pull requests test their checkout. Runs on `main` also install from the public GitHub repository and verify the commit recorded in each lock entry.

To repeat the public check locally, use a clean checkout of the current published `main` and run `npm run smoke -- --github`. A local edit under `skills/` or a different published revision can cause a mismatch. Use `npm run smoke` for unpublished changes.

[Back to the project](../README.md) · [Contributing](../CONTRIBUTING.md)
