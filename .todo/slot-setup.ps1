# Prepares a queue runner slot (a fresh worktree of this repository) for a plan:
# the main checkout's node_modules through a junction (slots never run npm install)
# and the locale merge driver the slot's rebase needs (scripts/merge-locale.mjs).
param(
  [Parameter(Mandatory)][string]$Main,
  [Parameter(Mandatory)][string]$Slot
)
$ErrorActionPreference = 'Stop'

$modules = Join-Path $Main 'node_modules'
if (-not (Test-Path $modules)) { throw "no node_modules in ${Main}: run npm install there first" }
$link = Join-Path $Slot 'node_modules'
if (-not (Test-Path $link)) { New-Item -ItemType Junction -Path $link -Target $modules | Out-Null }

git -C $Main config merge.locale-json.driver 'node scripts/merge-locale.mjs %O %A %B'
if ($LASTEXITCODE) { throw 'git config merge.locale-json.driver failed' }
