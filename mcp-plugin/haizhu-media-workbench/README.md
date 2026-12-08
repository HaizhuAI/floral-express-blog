# Haizhu Media Workbench (Antigravity MCP Plugin)

A sanitized, zero-dependency Antigravity MCP plugin for OpenAI-compatible image and video generation providers.

## Security Architecture

- **Sealed local vault**: On Windows, API base URLs and keys are encrypted with `Windows DPAPI (CurrentUser)` plus a local 256-bit random entropy file under `%LOCALAPPDATA%\HaizhuMediaWorkbench\vault.dpapi` (NTFS ACL restricted to the signed-in user). On macOS/Linux, an `AES-256-GCM` file with `0600` key permissions is stored under `~/.config/haizhu-media-workbench/`.
- **Zero credential read for AI models**: No MCP tool ever exposes API keys, bearer tokens, base URLs, IP addresses, or upstream media download URLs. Video tasks are referenced through opaque `vjob_*` tokens.
- **Output scrubbing**: Every tool response, error message, and history ledger entry passes through literal + regex redaction before leaving the server.
- **Write-only local Workbench UI**: Run `node server/workbench_ui.mjs` (or call `workbench_open_ui`) and open `http://127.0.0.1:47891` to add/rotate secrets, run reachability checks, test prompts, and inspect generated files.

## Included MCP Tools

| Tool | Description |
| :--- | :--- |
| `workbench_list_profiles` | Lists configured opaque aliases (`studio-image-a`, `studio-image-b`, `studio-video-a`) with SHA-256 fingerprints only |
| `workbench_list_models` | Fetches live model IDs per alias without revealing endpoint URLs |
| `workbench_health_check` | Reports reachability, latency, and model counts |
| `workbench_generate_image` | Generates images via `/images/generations` or `/chat/completions` with automatic fallback |
| `workbench_generate_video` | Starts and optionally polls async video generation (text-to-video or reference-frame image-to-video) |
| `workbench_check_video_job` | Polls an async video job via its opaque `vjob_*` token |
| `workbench_job_history` | Reads sanitized generation history from `history.jsonl` |
| `workbench_open_ui` | Starts the localhost-only write-only management UI on `127.0.0.1:47891` |

## Managing Credentials (Human Only)

```powershell
# Interactive hidden-input CLI
powershell -ExecutionPolicy Bypass -File .\scripts\vault_helper.ps1 -Action interactive

# Or launch the local browser Workbench UI
node .\server\workbench_ui.mjs
```
