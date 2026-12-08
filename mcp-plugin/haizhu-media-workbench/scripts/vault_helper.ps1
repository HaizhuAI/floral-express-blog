<#
.SYNOPSIS
  Sealed DPAPI credential vault helper for Haizhu Media Workbench.
  Encrypts API endpoints and keys under Windows CurrentUser DPAPI + local random entropy.
  Never writes plaintext credentials to disk or prints secrets to logs.
#>
param(
  [ValidateSet('seal', 'unseal', 'status', 'interactive', 'seal-from-env')]
  [string]$Action = 'status',
  [string]$VaultDir = (Join-Path $env:LOCALAPPDATA 'HaizhuMediaWorkbench'),
  [string]$FileName = 'vault.dpapi',
  [string]$EnvFile = ''
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Security
[Console]::InputEncoding = New-Object System.Text.UTF8Encoding($false)
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)

function Ensure-LockedVaultDir {
  param([string]$Dir)
  if (-not (Test-Path -LiteralPath $Dir)) {
    New-Item -ItemType Directory -Path $Dir -Force | Out-Null
  }
  try {
    $user = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
    & icacls $Dir /inheritance:r /grant:r "${user}:(OI)(CI)F" 2>&1 | Out-Null
  } catch {
    # Non-fatal if running in restricted ACL environment
  }
}

function Get-OrCreateEntropy {
  param([string]$Dir)
  $saltPath = Join-Path $Dir 'vault.salt'
  if (Test-Path -LiteralPath $saltPath) {
    return [System.IO.File]::ReadAllBytes($saltPath)
  }
  $bytes = New-Object byte[] 32
  $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
  [System.IO.File]::WriteAllBytes($saltPath, $bytes)
  return $bytes
}

function Protect-Utf8 {
  param([string]$PlainText, [string]$Dir)
  Ensure-LockedVaultDir -Dir $Dir
  $entropy = Get-OrCreateEntropy -Dir $Dir
  $plainBytes = [System.Text.Encoding]::UTF8.GetBytes($PlainText)
  $cipher = [System.Security.Cryptography.ProtectedData]::Protect(
    $plainBytes,
    $entropy,
    [System.Security.Cryptography.DataProtectionScope]::CurrentUser
  )
  [Array]::Clear($plainBytes, 0, $plainBytes.Length)
  return $cipher
}

function Unprotect-Utf8 {
  param([byte[]]$CipherBytes, [string]$Dir)
  $saltPath = Join-Path $Dir 'vault.salt'
  if (-not (Test-Path -LiteralPath $saltPath)) {
    throw 'Vault entropy file missing.'
  }
  $entropy = [System.IO.File]::ReadAllBytes($saltPath)
  $plainBytes = [System.Security.Cryptography.ProtectedData]::Unprotect(
    $CipherBytes,
    $entropy,
    [System.Security.Cryptography.DataProtectionScope]::CurrentUser
  )
  $text = [System.Text.Encoding]::UTF8.GetString($plainBytes)
  [Array]::Clear($plainBytes, 0, $plainBytes.Length)
  return $text
}

function Read-SafeVault {
  param([string]$Dir, [string]$File)
  $target = Join-Path $Dir $File
  if (-not (Test-Path -LiteralPath $target)) {
    return '{"version":1,"profiles":{}}'
  }
  $cipher = [System.IO.File]::ReadAllBytes($target)
  return Unprotect-Utf8 -CipherBytes $cipher -Dir $Dir
}

function Write-SafeVault {
  param([string]$Dir, [string]$File, [string]$Json)
  $cipher = Protect-Utf8 -PlainText $Json -Dir $Dir
  $target = Join-Path $Dir $File
  $tmp = "$target.tmp"
  [System.IO.File]::WriteAllBytes($tmp, $cipher)
  Move-Item -LiteralPath $tmp -Destination $target -Force
}

switch ($Action) {
  'status' {
    $target = Join-Path $VaultDir $FileName
    $exists = Test-Path -LiteralPath $target
    $count = 0
    if ($exists) {
      try {
        $obj = (Read-SafeVault -Dir $VaultDir -File $FileName) | ConvertFrom-Json
        if ($obj.profiles) {
          $count = ($obj.profiles.PSObject.Properties | Measure-Object).Count
        }
      } catch {
        $count = -1
      }
    }
    $out = [PSCustomObject]@{
      sealed = $exists
      encryption = 'Windows-DPAPI-CurrentUser'
      profileCount = $count
    } | ConvertTo-Json -Compress
    [Console]::Out.Write($out)
  }

  'seal' {
    $raw = [Console]::In.ReadToEnd()
    if ([string]::IsNullOrWhiteSpace($raw)) {
      throw 'Empty JSON payload on stdin.'
    }
    $null = $raw | ConvertFrom-Json
    Write-SafeVault -Dir $VaultDir -File $FileName -Json $raw
    [Console]::Out.Write('{"ok":true}')
  }

  'unseal' {
    if ($env:HAIZHU_VAULT_INTERNAL -ne '1') {
      throw 'Direct unseal blocked. Use the Haizhu Media Workbench MCP server or -Action interactive.'
    }
    $json = Read-SafeVault -Dir $VaultDir -File $FileName
    [Console]::Out.Write($json)
  }

  'seal-from-env' {
    if ([string]::IsNullOrWhiteSpace($EnvFile) -or -not (Test-Path -LiteralPath $EnvFile)) {
      throw 'Valid -EnvFile path is required.'
    }
    $kv = @{}
    foreach ($rawLine in [System.IO.File]::ReadAllLines($EnvFile, [System.Text.Encoding]::UTF8)) {
      $line = $rawLine.Trim()
      if (-not $line -or $line.StartsWith('#') -or -not $line.Contains('=')) { continue }
      $idx = $line.IndexOf('=')
      $k = $line.Substring(0, $idx).Trim()
      $v = $line.Substring($idx + 1).Trim().Trim('"').Trim("'")
      $kv[$k] = $v
    }
    $profiles = [ordered]@{}
    if ($kv['IMAGE_API_PRIMARY_BASE'] -and $kv['IMAGE_API_PRIMARY_KEY']) {
      $profiles['studio-image-a'] = [ordered]@{
        id = 'studio-image-a'
        label = 'Primary Image Studio'
        capabilities = @('image', 'edit')
        defaultModel = 'banana_pro'
        priority = 1
        enabled = $true
        baseUrl = $kv['IMAGE_API_PRIMARY_BASE'].TrimEnd('/')
        apiKey = $kv['IMAGE_API_PRIMARY_KEY']
        updatedAt = (Get-Date).ToUniversalTime().ToString('o')
      }
    }
    if ($kv['IMAGE_API_SECONDARY_BASE'] -and $kv['IMAGE_API_SECONDARY_KEY']) {
      $profiles['studio-image-b'] = [ordered]@{
        id = 'studio-image-b'
        label = 'Secondary Image Studio'
        capabilities = @('image')
        defaultModel = 'gpt-image261k'
        priority = 3
        enabled = $true
        baseUrl = $kv['IMAGE_API_SECONDARY_BASE'].TrimEnd('/')
        apiKey = $kv['IMAGE_API_SECONDARY_KEY']
        updatedAt = (Get-Date).ToUniversalTime().ToString('o')
      }
    }
    if ($kv['VIDEO_API_BASE'] -and $kv['VIDEO_API_KEY']) {
      $profiles['studio-video-a'] = [ordered]@{
        id = 'studio-video-a'
        label = 'Video & Hybrid Studio'
        capabilities = @('video', 'image')
        defaultModel = 'veo-3.1-fast'
        priority = 2
        enabled = $true
        baseUrl = $kv['VIDEO_API_BASE'].TrimEnd('/')
        apiKey = $kv['VIDEO_API_KEY']
        updatedAt = (Get-Date).ToUniversalTime().ToString('o')
      }
    }
    $payload = [ordered]@{
      version = 1
      updatedAt = (Get-Date).ToUniversalTime().ToString('o')
      profiles = $profiles
    } | ConvertTo-Json -Depth 6 -Compress
    Write-SafeVault -Dir $VaultDir -File $FileName -Json $payload
    $summary = [PSCustomObject]@{
      ok = $true
      sealedProfiles = @($profiles.Keys)
      encryption = 'Windows-DPAPI-CurrentUser'
    } | ConvertTo-Json -Compress
    [Console]::Out.Write($summary)
  }

  'interactive' {
    Write-Host '=== Haizhu Media Workbench - Human-Only Sealed Vault Manager ===' -ForegroundColor Cyan
    Write-Host "Encryption: Windows DPAPI (CurrentUser)"
    $current = (Read-SafeVault -Dir $VaultDir -File $FileName) | ConvertFrom-Json
    $map = [ordered]@{}
    if ($current.profiles) {
      foreach ($p in $current.profiles.PSObject.Properties) {
        $map[$p.Name] = $p.Value
      }
    }
    Write-Host "Existing aliases: $(if ($map.Count -gt 0) { ($map.Keys -join ', ') } else { '(none)' })"
    $alias = Read-Host 'Profile alias (e.g. studio-image-a, studio-image-b, studio-video-a)'
    if ([string]::IsNullOrWhiteSpace($alias)) { throw 'Alias cannot be empty.' }
    $alias = $alias.Trim().ToLowerInvariant()
    $label = Read-Host 'Display label (e.g. Primary Image Studio)'
    $capsRaw = Read-Host 'Capabilities comma-separated (image,video,edit) [image]'
    if ([string]::IsNullOrWhiteSpace($capsRaw)) { $capsRaw = 'image' }
    $caps = @($capsRaw.Split(',') | ForEach-Object { $_.Trim().ToLowerInvariant() } | Where-Object { $_ })
    $defaultModel = Read-Host 'Default model ID (optional)'
    $baseUrl = (Read-Host 'API Base URL (e.g. https://host/v1)').Trim().TrimEnd('/')
    $secKey = Read-Host 'API Key (hidden input)' -AsSecureString
    $bstr = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($secKey)
    try {
      $plainKey = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
    } finally {
      [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
    }
    if (-not $baseUrl -or -not $plainKey) { throw 'Base URL and API key are required.' }
    $map[$alias] = [ordered]@{
      id = $alias
      label = if ($label) { $label.Trim() } else { $alias }
      capabilities = $caps
      defaultModel = $defaultModel.Trim()
      priority = ($map.Count + 1)
      enabled = $true
      baseUrl = $baseUrl
      apiKey = $plainKey
      updatedAt = (Get-Date).ToUniversalTime().ToString('o')
    }
    $payload = [ordered]@{
      version = 1
      updatedAt = (Get-Date).ToUniversalTime().ToString('o')
      profiles = $map
    } | ConvertTo-Json -Depth 6 -Compress
    Write-SafeVault -Dir $VaultDir -File $FileName -Json $payload
    Write-Host "Sealed profile '$alias' successfully. No plaintext credentials written." -ForegroundColor Green
  }
}
