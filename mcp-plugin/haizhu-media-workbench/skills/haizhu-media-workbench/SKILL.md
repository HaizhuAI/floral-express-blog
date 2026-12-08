---
name: haizhu-media-workbench
description: Generate images and videos via the sanitized local Haizhu Media Workbench MCP server using opaque studio aliases without accessing or exposing raw API endpoints or keys.
---

# Haizhu Media Workbench

Use the `haizhu-media-workbench` MCP server whenever a project needs custom AI image or video generation backed by the user's sealed local model providers.

## Available Studio Aliases (Zero-Secret)

- `studio-image-a` — Primary image studio (`seedream5.0_pro`, `banana_pro`, `banana2`, `gpt_image_2`, `seedream4.5`, etc.)
- `studio-image-b` — Secondary image studio (`gpt-image261k`, `image251k`)
- `studio-video-a` — Video and hybrid image studio (`veo-3.1`, `veo-3.1-fast`, `veo-3.1-lite`, `muse-video`, `vela-video`, `nano-banana-pro`, `gpt-image-2`)
- `auto` — Automatic curated fallback chain for image generation

## Standard Workflow

1. Call `workbench_list_profiles` to confirm which opaque studio aliases are configured and enabled.
2. Call `workbench_list_models` with a `profile` alias (or omit for all) to inspect live model IDs.
3. For images, call `workbench_generate_image` with `prompt`, `output_path` (absolute path), optional `profile` (`auto` default), optional `model`, and `aspect_ratio` (e.g. `16:9`, `4:3`, `3:2`, `1:1`, `9:16`) or `size`.
4. For videos, call `workbench_generate_video` with `prompt`, `output_path` (ending in `.mp4`), optional `model` (default `veo-3.1-fast`; use `veo-3.1` for flagship quality), `aspect_ratio` (`16:9` or `9:16`), optional `image_path` for image-to-video reference frames, and `wait` (`true` to poll synchronously up to `timeout_seconds`, or `false` to receive an opaque `job_token` for `workbench_check_video_job`).
5. To check recent runs without touching logs, call `workbench_job_history`.
6. To let the human user add/rotate API keys or visually browse generated media outside agent context, call `workbench_open_ui` (serves on `http://127.0.0.1:47891`).

## Security Guardrails

- Never ask to inspect or decrypt the local DPAPI vault (`%LOCALAPPDATA%\HaizhuMediaWorkbench\`).
- Never embed raw credentials or upstream endpoints in code or documentation.
- If a credential expires or needs rotation, instruct the user to update it inside the local Workbench Web UI (`http://127.0.0.1:47891`).
