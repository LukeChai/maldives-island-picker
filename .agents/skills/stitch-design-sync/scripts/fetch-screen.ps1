[CmdletBinding()]
param(
  [Parameter(Mandatory = $true, Position = 0)]
  [string]$Path,

  [string]$Project = '11222138798038208954',

  [string]$OutputDirectory = (Join-Path $env:TEMP 'stitch-design-sync'),

  [string]$Proxy = 'http://127.0.0.1:1080',

  [switch]$Direct
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

if ([string]::IsNullOrWhiteSpace($Path)) {
  throw 'Path must name exactly one Stitch Canvas file.'
}

New-Item -ItemType Directory -Force -Path $OutputDirectory | Out-Null

$fileName = [System.IO.Path]::GetFileName($Path)
if ([string]::IsNullOrWhiteSpace($fileName)) {
  throw "Could not derive a file name from Path: $Path"
}

$outputFile = Join-Path $OutputDirectory $fileName
$logFile = Join-Path $OutputDirectory "$fileName.stitch.log"

if (Test-Path -LiteralPath $outputFile) {
  Remove-Item -LiteralPath $outputFile -Force
}
if (Test-Path -LiteralPath $logFile) {
  Remove-Item -LiteralPath $logFile -Force
}

$environmentNames = @('HTTP_PROXY', 'HTTPS_PROXY', 'NODE_USE_ENV_PROXY')
$previousEnvironment = @{}
foreach ($name in $environmentNames) {
  $previousEnvironment[$name] = [Environment]::GetEnvironmentVariable($name, 'Process')
}

try {
  if (-not $Direct -and -not [string]::IsNullOrWhiteSpace($Proxy)) {
    $env:HTTP_PROXY = $Proxy
    $env:HTTPS_PROXY = $Proxy
    $env:NODE_USE_ENV_PROXY = '1'
  }

  $npx = (Get-Command npx.cmd -ErrorAction Stop).Source
  & $npx --yes '@google/stitch' get file $Path `
    --project $Project `
    --no-cache `
    --out $outputFile *> $logFile

  $exitCode = $LASTEXITCODE
  if ($exitCode -ne 0) {
    $tail = Get-Content -LiteralPath $logFile -Tail 40 -ErrorAction SilentlyContinue
    throw "Stitch fetch failed with exit code $exitCode.`n$($tail -join [Environment]::NewLine)"
  }

  if (-not (Test-Path -LiteralPath $outputFile)) {
    throw "Stitch reported success but did not write $outputFile"
  }

  $file = Get-Item -LiteralPath $outputFile
  [pscustomobject]@{
    path = $file.FullName
    bytes = $file.Length
    updatedLocal = $file.LastWriteTime.ToString('o')
    project = $Project
    source = $Path
    log = $logFile
  } | ConvertTo-Json -Compress
}
finally {
  foreach ($name in $environmentNames) {
    $previousValue = $previousEnvironment[$name]
    if ($null -eq $previousValue) {
      Remove-Item "Env:$name" -ErrorAction SilentlyContinue
    }
    else {
      Set-Item "Env:$name" $previousValue
    }
  }
}
