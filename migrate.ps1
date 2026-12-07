<#
    Personal Space - migrate an existing project to this build.

    What it does:
      1. Checks both folders are what you think they are.
      2. Backs up your current app/, lib/, components/ and config files.
      3. Copies the new source over your project.
      4. Leaves .env.local, .git and node_modules untouched.

    Usage (from the extracted folder):
      powershell -ExecutionPolicy Bypass -File .\migrate.ps1
      powershell -ExecutionPolicy Bypass -File .\migrate.ps1 -Target "D:\other\personal-space"
#>

param(
    [string]$NewProject = (Join-Path $PSScriptRoot "personal-space"),
    [string]$Target = "C:\Users\arune\Desktop\Internships and projects\Personal_Web_Portfolio\personal-space"
)

$ErrorActionPreference = "Stop"

function Fail($message) {
    Write-Host "STOP: $message" -ForegroundColor Red
    exit 1
}

Write-Host "New build : $NewProject"
Write-Host "Target    : $Target"
Write-Host ""

if (-not (Test-Path (Join-Path $NewProject "app"))) {
    Fail "The new build folder was not found. Run this script from inside the extracted zip."
}
if (-not (Test-Path (Join-Path $NewProject "package.json"))) {
    Fail "The new build folder has no package.json."
}
if (-not (Test-Path (Join-Path $Target "package.json"))) {
    Fail "The target folder has no package.json. Check the -Target path."
}
if (-not (Test-Path (Join-Path $Target ".env.local"))) {
    Write-Host "WARNING: no .env.local in the target. You will need to create one." -ForegroundColor Yellow
}

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backup = Join-Path $Target "_old_backup_$stamp"
New-Item -ItemType Directory -Path $backup | Out-Null

Write-Host "Backing up to $backup" -ForegroundColor Cyan
foreach ($item in @("app", "lib", "components", "next.config.ts", "package.json", "tsconfig.json", "eslint.config.mjs")) {
    $path = Join-Path $Target $item
    if (Test-Path $path) {
        Copy-Item $path -Destination $backup -Recurse -Force
        Write-Host "  backed up $item"
    }
}

Write-Host ""
Write-Host "Copying new source" -ForegroundColor Cyan
foreach ($item in @("app", "lib", "components", "supabase", "next.config.ts", "package.json", "tsconfig.json", "eslint.config.mjs", ".gitignore", "README.md", "MIGRATE.md", ".env.local.example")) {
    $from = Join-Path $NewProject $item
    if (Test-Path $from) {
        Copy-Item $from -Destination $Target -Recurse -Force
        Write-Host "  copied $item"
    }
}

Write-Host ""
Write-Host "Verifying the Turbopack/Tailwind rule landed" -ForegroundColor Cyan
$config = Get-Content (Join-Path $Target "next.config.ts") -Raw
if ($config -match "turbopack") {
    Write-Host "  next.config.ts contains the turbopack rule - good." -ForegroundColor Green
} else {
    Write-Host "  next.config.ts is MISSING the turbopack rule. Copy it manually." -ForegroundColor Red
}

Write-Host ""
Write-Host "Done. Your .env.local, .git and node_modules were not touched." -ForegroundColor Green
Write-Host "Backup of the previous version: $backup"
Write-Host ""
Write-Host "Next:" -ForegroundColor Cyan
Write-Host "  Set-Location `"$Target`""
Write-Host "  npm install"
Write-Host "  npm run build"
Write-Host "  npm run lint"
Write-Host ""
Write-Host "Then run supabase/schema.sql in the Supabase SQL Editor."
