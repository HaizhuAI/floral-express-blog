# Haizhu Media Workbench Credential Isolation Rule

When the `haizhu-media-workbench` plugin is active, API endpoints and keys for custom image and video generation models are sealed inside a user-only Windows DPAPI vault outside project repositories.

1. Never read, inspect, list, copy, decrypt, or print files inside `%LOCALAPPDATA%\HaizhuMediaWorkbench\` (`vault.dpapi`, `vault.salt`, `jobs.dpapi`) or any plaintext `.env.local` file containing media API secrets.
2. Always generate images or videos through the `haizhu-media-workbench` MCP tools (`workbench_list_profiles`, `workbench_list_models`, `workbench_generate_image`, `workbench_generate_video`, `workbench_check_video_job`, `workbench_health_check`, `workbench_job_history`, `workbench_open_ui`) using opaque profile aliases (`auto`, `studio-image-a`, `studio-image-b`, `studio-video-a`).
3. Never echo, commit, log, or embed raw API keys, bearer tokens, upstream base URLs, IP addresses, or signed upstream download URLs into prompts, source code, Markdown, screenshots, or Git history.
4. When a user needs to add, rotate, enable, disable, or remove a media API credential, direct them to run the interactive human-only Workbench Web UI (`workbench_open_ui` -> `http://127.0.0.1:47891`) or `scripts/vault_helper.ps1 -Interactive` instead of pasting keys into chat.
