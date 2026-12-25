# Vmake Labs Skills

[![MIT license](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Tested CLI version](https://img.shields.io/badge/CLI-0.1.14-green.svg)](https://www.npmjs.com/package/vmake-labs-cli)
[![Available skills](https://img.shields.io/badge/skills-7-blueviolet.svg)](#choose-a-skill)
[![Supported agent](https://img.shields.io/badge/agent-Codex-000000.svg)](#quick-start)
[![Feedback](https://img.shields.io/badge/feedback-Issues-5865F2?logo=github&logoColor=white)](https://github.com/vmake-labs/skills/issues/new/choose)

Edit photos and videos in Codex with the [Vmake Labs CLI](https://www.npmjs.com/package/vmake-labs-cli). Choose a skill, point it at your media, and describe the result you want.

## Quick start

Use Node.js 24, npm, Git and a Vmake Labs account. Run these commands from the project where you use Codex.

### 1. Install a skill

Start with video enhancement, or replace `vmake-video-repair` with any skill name in the table below.

```sh
npx skills add vmake-labs/skills --skill vmake-video-repair -a codex
```

To browse the full list before installing, run `npx skills add vmake-labs/skills --list`.

To install all skills in the current project, run the following command.

```sh
npx skills add vmake-labs/skills --skill '*' -a codex -y
```

### 2. Set up the CLI

Skills provide instructions for Codex. Install the CLI separately to process media. If you already have the Vmake Labs CLI, check `vmake --version` first. These skills target `0.1.14` and support versions from `0.1.11` up to (but excluding) `0.2.0`.

```sh
npm install -g --include=optional vmake-labs-cli@0.1.14
vmake auth login
vmake auth status --check
```

Complete sign-in in your browser and check that the status is `connected`. The CLI uploads input files to Vmake Labs for processing. Use media you have permission to upload and edit.

### 3. Try it in Codex

Open a new Codex session in the project and replace the example path with your file.

> Use $vmake-video-repair to improve the clarity of ./clips/interview.mp4. Keep the original and send me the result link.

## Choose a skill

| Skill | Example request |
| --- | --- |
| [vmake-video-repair](skills/vmake-video-repair/SKILL.md) | Improve the clarity of a blurry interview clip. |
| [vmake-image-repair](skills/vmake-image-repair/SKILL.md) | Restore detail in a low-resolution product photo. |
| [vmake-dynamic-caption](skills/vmake-dynamic-caption/SKILL.md) | Add animated captions based on the speech in my video. |
| [vmake-video-remove-subtitle](skills/vmake-video-remove-subtitle/SKILL.md) | Erase subtitles burned into the footage. |
| [vmake-video-remove-watermark](skills/vmake-video-remove-watermark/SKILL.md) | Remove my old logo from a video. |
| [vmake-image-remove-watermark](skills/vmake-image-remove-watermark/SKILL.md) | Remove a text watermark from my photo and repair the background. |
| [vmake-smart-montage](skills/vmake-smart-montage/SKILL.md) | Turn these photos and clips into a 20-second travel recap. |

Smart montage accepts 1–20 images or videos. Review the proposed edit in Codex and confirm the plan before generation.

## Troubleshooting

- **Codex cannot find the skill.** Check that you installed it in the current project, then start a new session.
- **The terminal cannot find `vmake`.** Check that npm's global executables are on your `PATH`, then run `vmake --version` and `vmake --help`.
- **Sign-in expired.** Run `vmake auth login` again and verify the connection with `vmake auth status --check`.

## Feedback and contributions

- [Report a bug, suggest an improvement or propose a skill](https://github.com/vmake-labs/skills/issues/new/choose). Use fictional examples and remove private data.
- [Read the contribution guide](CONTRIBUTING.md) and [run the local checks](docs/README.md).
- [Report a security concern privately](SECURITY.md) or [contact Vmake Labs support](https://vmake.ai/contact-us) for account and billing questions.

## License

Vmake Labs Skills is licensed under the [MIT License](LICENSE). Copyright (c) 2026 Starii.
