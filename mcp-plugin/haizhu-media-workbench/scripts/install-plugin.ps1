<#
.SYNOPSIS
  Installs the sanitized Haizhu Media Workbench plugin into Antigravity (~/.gemini/config/plugins/haizhu-media-workbench).
  Zero credentials are copied or embedded. Run vault_helper.ps1 -Action interactive afterwards to seal your keys.
#>
param(
  [string]$TargetRoot = (Join-Path $env:USERPROFILE '.gemini\config\plugins\haizhu-media-workbench')
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$sourceRoot = Split-Path -Parent $PSScriptRoot
$nodeCmd = (Get-Command node -ErrorAction Stop).Source

New-Item -ItemType Directory -Path $TargetRoot -Force | Out-Null
foreach ($sub in @('assets', 'rules', 'scripts', 'server', 'skills')) {
  $src = Join-Path $sourceRoot $sub
  if (Test-Path -LiteralPath $src) {
    Copy-Item -Path $src -Destination $TargetRoot -Recurse -Force
  }
}
foreach ($file in @('plugin.json', 'README.md')) {
  $src = Join-Path $sourceRoot $file
  if (Test-Path -LiteralPath $src) {
    Copy-Item -Path $src -Destination (Join-Path $TargetRoot $file) -Force
  }
}

$serverPath = Join-Path $TargetRoot 'server\mcp_server.mjs'
$mcpConfig = [ordered]@{
  mcpServers = [ordered]@{
    'haizhu-media-workbench' = [ordered]@{
      command = $nodeCmd
      args = @($serverPath)
      env = [ordered]@{
        HAIZHU_WORKBENCH_PORT = '47891'
      }
    }
  }
} | ConvertTo-Json -Depth 5

[System.IO.File]::WriteAllText((Join-Path $TargetRoot 'mcp_config.json'), $mcpConfig + "`n", (New-Object System.Text.UTF8Encoding($false)))
Write-Host "Installed haizhu-media-workbench to $TargetRoot" -ForegroundColor Green
Write-Host "Next step: run 'powershell -ExecutionPolicy Bypass -File `"$TargetRoot\scripts\vault_helper.ps1`" -Action interactive' to seal your API keys."
