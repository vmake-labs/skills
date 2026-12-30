# Vmake Labs Skills

[![MIT license](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![CLI installation tag](https://img.shields.io/badge/CLI-latest-green.svg)](https://www.npmjs.com/package/vmake-labs-cli)
[![Available skills](https://img.shields.io/badge/skills-7-blueviolet.svg)](#choose-a-skill)
[![Supported agent](https://img.shields.io/badge/agent-Codex%20%2B%20Claude%20Code-000000.svg)](#quick-start)
[![Feedback](https://img.shields.io/badge/feedback-Issues-5865F2?logo=github&logoColor=white)](https://github.com/vmake-labs/skills/issues/new/choose)

[Vmake Labs](https://vmake.ai) (formerly Vmake AI) is the ultimate AI social video studio that helps small businesses generate, enhance, and optimize videos to capture attention, build brands, and drive sales.

This official repository contains seven agent skills that let Codex and Claude Code enhance videos and images, remove watermarks and burned-in subtitles, add animated captions, and turn photos and clips into a montage.

Choose a skill, point it at your media, and describe the result you want. Your agent runs the job through the [Vmake Labs CLI](https://www.npmjs.com/package/vmake-labs-cli) and returns the result.

## Quick start

Use Node.js 24, npm, Git and a Vmake Labs account. Choose one installation method for your agent, then set up the CLI.

### 1. Install the skills

#### Claude Code

If you already followed the [Vmake Labs setup prompt](https://vmake.ai/mcp), your project has the skills. Skip to [CLI setup](#2-set-up-the-cli) to check your installation. Installing the plugin alongside project skills can give you duplicate commands.

**Plugin installation** (Claude Code 2.1.275 or later). Run this in Claude Code to install all seven skills from the Vmake Labs marketplace.

```text
/plugin install vmake-cli --marketplace vmake-labs/skills
```

Run `/reload-plugins` or start a new session. Type `/vmake-cli:vmake-video-repair` to select the video enhancer.

**Project installation**. To install the skills just for your current project, run this in its directory instead.

```sh
npx skills add vmake-labs/skills --skill '*' -a claude-code -y
```

#### Codex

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

Each skill checks npm for the latest stable Vmake Labs CLI that meets its minimum version. On first use, the setup script can install the CLI globally or update an existing npm global installation. If the lookup fails, the skill can still use a compatible local CLI. If none is installed, check your network and npm registry before retrying.

To install the CLI manually and sign in, run the following commands.

```sh
npm install -g --include=optional vmake-labs-cli@latest
vmake auth login
vmake auth status --check
```

Complete sign-in in your browser and check that the status is `connected`. The CLI uploads input files to Vmake Labs for processing. Use media you have permission to upload and edit.

### 3. Try it in your agent

Open a new session in the project and replace the example path with your file.

> Use Vmake Labs to improve the clarity of ./clips/interview.mp4. Keep the original and send me the result link.

## Choose a skill

| Skill | What it does | Example request |
| --- | --- | --- |
| [vmake-video-repair](skills/vmake-video-repair/SKILL.md) | AI video enhancer | Improve the clarity of a blurry interview clip. |
| [vmake-image-repair](skills/vmake-image-repair/SKILL.md) | AI image enhancer | Restore detail in a low-resolution product photo. |
| [vmake-dynamic-caption](skills/vmake-dynamic-caption/SKILL.md) | Automatic caption generator | Add animated captions based on the speech in my video. |
| [vmake-video-remove-subtitle](skills/vmake-video-remove-subtitle/SKILL.md) | Burned-in subtitle remover | Erase subtitles burned into the footage. |
| [vmake-video-remove-watermark](skills/vmake-video-remove-watermark/SKILL.md) | Video watermark remover | Remove my old logo from a video. |
| [vmake-image-remove-watermark](skills/vmake-image-remove-watermark/SKILL.md) | Image text and text-watermark remover | Remove a text watermark from my photo and repair the background. |
| [vmake-smart-montage](skills/vmake-smart-montage/SKILL.md) | AI video montage maker | Turn these photos and clips into a 20-second travel recap. |

### Enhance a blurry video

`vmake-video-repair` improves clarity and detail and reduces visual noise in one video. Use it for soft interview footage, low-resolution clips or noisy recordings. It does not process the audio track. For the web version, see [Vmake Labs Video Enhancer](https://vmake.ai/video-enhancer).

### Enhance a photo or restore an old one

`vmake-image-repair` improves the clarity and detail of one image. Use it for blurry photos, low-resolution product shots or old photographs. If you'd rather work in a browser, try [Vmake Labs Image Enhancer](https://vmake.ai/image-enhancer).

### Add animated captions to a video

`vmake-dynamic-caption` creates captions from the speech in a video or from an existing subtitle timeline. Use it for talking-head videos, social clips or a finished edit that needs captions. If you don't choose a caption style, the service picks one at random. To caption a video online, visit [Vmake Labs Caption Generator](https://vmake.ai/auto-generated-captions).

### Remove burned-in subtitles from a video

`vmake-video-remove-subtitle` finds subtitles or text that are part of the picture, removes them and repairs the covered frames. Use it to clean up footage before adding new captions, for example in another language. The web version is [Vmake Labs Subtitle Remover](https://vmake.ai/remove-subtitles-from-video).

### Remove a watermark from a video

`vmake-video-remove-watermark` removes watermark overlays from a video and repairs the frames. Use it to clean up your own footage, such as videos that carry an old logo. Only edit videos you own or have permission to change. You can do the same job online with [Vmake Labs Video Watermark Remover](https://vmake.ai/video-watermark-remover).

### Remove text or a text watermark from an image

`vmake-image-remove-watermark` removes text and text watermarks from one image and repairs the background. Use it to clean up text overlays on photos you own or have permission to change. To edit a photo in your browser, open [Vmake Labs Image Watermark Remover](https://vmake.ai/image-watermark-remover).

### Turn photos and clips into a montage

`vmake-smart-montage` combines 1–20 images or videos into one video. Use it for travel recaps, vlogs, talking-head edits or product stories. You can ask for a target length of 5–180 seconds. Review the proposed edit and confirm the plan before generation. To generate videos online from text or images, see [Vmake Labs AI Video Generator](https://vmake.ai/ai-video-generator).

## Supported files

These are the input limits in Vmake Labs CLI `0.1.14`.

| Input | Formats | Maximum size | Other limits |
| --- | --- | --- | --- |
| Video | MP4, MOV, M4V, 3GP, AVI | 1,024 MB | 20 minutes; 2160 px short side; 4096 px long side |
| Image | JPG, JPEG, PNG, WebP | 20 MB | 4096 px on the longest side |

## FAQ

### What is Vmake Labs?

Vmake Labs (formerly Vmake AI) is the ultimate AI social video studio that helps small businesses generate, enhance, and optimize videos to capture attention, build brands, and drive sales. It is operated by Starii Tech Pty Ltd. You can use it on [vmake.ai](https://vmake.ai) or through its CLI, MCP server and API.

### Which AI agents do these skills support?

Use the CLI skills with [Claude Code](#claude-code) or [Codex](#codex). For ChatGPT, Claude chat, Gemini or Cursor, follow the [Vmake Labs MCP setup guide](https://vmake.ai/mcp).

### What is the difference between the skills, CLI, MCP server and API?

- **Skills** tell your agent how to complete a media task with the CLI.
- **The CLI** uploads files and runs jobs from a terminal.
- **The MCP server** connects Vmake Labs to AI assistants that support MCP.
- **The API** lets developers add image and video processing to their own products. See the [developer documentation](https://vmake.ai/developers/docs/).

### Are the skills free?

The skills are free to install under the MIT License. Media processing runs on your Vmake Labs account and is subject to its plan and usage limits. See [current pricing](https://vmake.ai/pricing).

### Are my files uploaded?

Yes. The CLI uploads input files to Vmake Labs for processing and does not overwrite your originals. Read the [privacy policy](https://vmake.ai/privacy-policy) before you upload sensitive media.

## Troubleshooting

- **Claude Code cannot find the plugin.** Run `/plugin` to check that `vmake-cli@vmake-labs` is enabled, then run `/reload-plugins`.
- **A project skill is missing.** Start a new session in the project where you installed it. In Claude Code, look under `.claude/skills/`.
- **The terminal cannot find `vmake`.** Check that npm's global executables are on your `PATH`, then run `vmake --version` and `vmake --help`.
- **Sign-in expired.** Run `vmake auth login` again and verify the connection with `vmake auth status --check`.

## Feedback and contributions

- [Report a bug, suggest an improvement or propose a skill](https://github.com/vmake-labs/skills/issues/new/choose). Use fictional examples and remove private data.
- [Read the contribution guide](CONTRIBUTING.md) and [run the local checks](docs/README.md).
- [Report a security concern privately](SECURITY.md) or [contact Vmake Labs support](https://vmake.ai/contact-us) for account and billing questions.

## License

Vmake Labs Skills is licensed under the [MIT License](LICENSE). Copyright (c) 2026 Starii.
