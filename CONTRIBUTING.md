# Contributing to Vmake Skills

Start with the [issue chooser](https://github.com/vmake-labs/skills/issues/new/choose). Search for an existing report first. For security concerns, use the [private reporting instructions](SECURITY.md).

## Choose a contribution

- **Bug report** — include a minimal prompt or command, the expected result and what happened. Share only a redacted error excerpt.
- **Feature request** — explain how an existing skill or installation step could work better. Include a way to verify the improvement.
- **New skill proposal** — describe the workflow, example prompts and how it differs from the closest existing skill.
- **Documentation, templates and CI** — open a pull request with a focused change. Small corrections can go straight to a pull request.

Keep credentials, sign-in links, signed URLs, session or task identifiers, local paths and private media out of public reports, commits and screenshots. Use [Vmake support](https://vmake.ai/contact-us) for account and billing questions.

## Changes to skills

Maintainers publish the directories under `skills/` from a separate source of truth. Open an issue before changing a skill. A proposed patch is welcome. Maintainers apply accepted changes upstream and synchronize the affected skills here so the next update preserves the fix.

Keep each skill independently installable. Use its own `metadata.version` and update that version when instructions or resources change. When adding or renaming a skill, update the [catalog](README.md#choose-a-skill) and both affected-skill dropdowns.

## Open a pull request

1. Fork the repository and create a branch from `main`.
2. Keep documentation and templates in English. Update examples when behavior changes.
3. Run the [local checks](docs/README.md) with Node.js 24 and review the diff.
4. Link the issue, explain what changed for users and record what you tested. Mention any compatibility changes or checks you could not run.
