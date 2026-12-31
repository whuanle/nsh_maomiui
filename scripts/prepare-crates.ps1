#requires -Version 7.0
# Build isolated crates from the same file lists as verify-package.ps1. Never upload here.
param([Parameter(Mandatory)][string]$Destination, [switch]$AiOnly)
$ErrorActionPreference = 'Stop'
$repo = Split-Path $PSScriptRoot -Parent
node "$PSScriptRoot/check-layers.mjs"
if ($LASTEXITCODE) { throw 'Package version or boundary check failed' }
$root = (New-Item -ItemType Directory -Path $Destination).FullName
$catalog = Import-PowerShellDataFile "$PSScriptRoot/extensions.psd1"
. "$PSScriptRoot/extension-package.ps1"
$core = Get-Content -Raw "$repo/src/framework/nsh.json" | ConvertFrom-Json
$summary = @{
    chat = 'Headless agents, streaming protocols, chat UI and tool approvals for Maomi UI and Native Shell (NSH)'
    core = 'TSX components, themes, routing and application services for Native Shell (NSH)'
    designs = 'Design collections, interactive components and transitions for Maomi UI and Native Shell (NSH)'
    editor = 'Code and rich text editing, diff views and Markdown/HTML display for Maomi UI and Native Shell (NSH)'
    plot = 'Charts and plotting components for Maomi UI and Native Shell (NSH)'
    shader = 'Shader effects and transitions for Maomi UI and Native Shell (NSH)'
    terminal = 'Terminal view for Maomi UI and Native Shell (NSH)'
    video = 'Video playback with platform fallbacks for Maomi UI and Native Shell (NSH)'
    webview = 'Embedded web view for Maomi UI and Native Shell (NSH)'
}
$packages = @('chat')
if (!$AiOnly) { $packages = @('core') + @($catalog.Keys | Sort-Object) }
foreach ($kind in $packages) {
    $main = $kind -eq 'core'
    $name = if ($main) { 'maomi-ui' } else { "maomi-ui-$kind" }
    $stage = (New-Item -ItemType Directory "$root/$name").FullName
    $license = 'MIT'
    if ($main) {
        node "$PSScriptRoot/copy-framework.mjs" $stage
        if ($LASTEXITCODE) { throw 'Framework copy failed' }
        Copy-Item -LiteralPath "$repo/theme.json" -Destination $stage
        $jpeg = Get-Content -Raw "$stage/platform/images/jpeg-encoder.js"
        if ($jpeg.IndexOf('function JPEGEncoder(') -le 0) { throw 'Check JPEG notices' }
        $jpeg.Substring(0, $jpeg.IndexOf('function JPEGEncoder(')).Trim() | Set-Content "$stage/THIRD-PARTY-NOTICES.txt"
        $license = 'MIT AND BSD-3-Clause'
        $usage = @'
Merge the bundled `theme.json` into your app theme and set `"theme": "theme.json"` in the app's `nsh.json`.

```tsx
import { Button } from "maomi-ui";

export function SaveButton() {
  return <Button label="Save" />;
}
```

Enable the emoji-picker host feature to use `EmojiPicker` from `maomi-ui/emoji`. Import application services from `maomi-ui/app`, runtime APIs from `maomi-ui/runtime`, and platform adapters from `maomi-ui/platform`.

Maomi UI code is MIT licensed. The JPEG encoder includes BSD-3-Clause code. See THIRD-PARTY-NOTICES.txt.
'@
    } else {
        $source = "$repo/src/extensions/$kind"
        $files = @(Get-MaomiExtensionFiles $source $kind $catalog[$kind] $core.version)
        Copy-MaomiExtension $source $stage $files
        $imports = Get-Content "$repo/examples/extensions/$kind.tsx" | Where-Object {
            $_.Contains('from "' + $name + '"') -or $_.Contains('from "' + $name + '/')
        }
        if (!$imports) { throw "Missing example for $kind" }
        $usage = "This module depends on maomi-ui $($core.version) through nsh.json."
        if ($kind -eq 'chat') {
            $usage += @'

Import the headless engine from `maomi-ui-chat/ai`, protocol profiles from `maomi-ui-chat/protocols` and storage from `maomi-ui-chat/storage`. These entries do not import NSH or the default chat UI. The `/runtime` entry connects the engine to NSH. The package root provides the ready-made chat UI.

[Runnable dashboard example](https://github.com/whuanle/nsh_maomiui/tree/main/examples/ai-assistant)
'@
        } elseif ($kind -eq 'editor') {
            $usage += ' Enable editor for code editing and diffs or rich-editor for maomi-ui-editor/rich. Use maomi-ui-editor/view for Markdown and HTML without either editor feature.'
        } elseif ($catalog[$kind].features.Count) {
            $usage += ' Add ' + ($catalog[$kind].features -join ', ') + ' to the features array in the app''s nsh.json.'
        }
        $usage += "`n`n" + '```tsx' + "`n" + ($imports -join "`n") + "`n" + '```'
    }
    $pkg = Get-Content -Raw "$stage/nsh.json" | ConvertFrom-Json
    $expected = if ($main) { $core } else { Get-Content -Raw "$source/nsh.json" | ConvertFrom-Json }
    if ($pkg.name -cne $name -or $pkg.version -cne $expected.version) { throw "Invalid package $name" }
    foreach ($export in $pkg.exports.PSObject.Properties.Value) {
        if (!(Test-Path -LiteralPath "$stage/$export" -PathType Leaf)) { throw "Missing export $export" }
    }
    if ($pkg.nsh -ne $core.nsh -or $pkg.nsh -notmatch '^>=(\d+\.\d+\.\d+)$') { throw "Invalid NSH requirement for $name" }
    $minimumNSH = $Matches[1]
    Copy-Item -LiteralPath "$repo/scripts/crates/LICENSE-MIT" -Destination $stage
    @"
[package]
name = "$name"
version = "$($pkg.version)"
edition = "2021"
description = "$($summary[$kind])"
license = "$license"
readme = "README.md"
repository = "https://github.com/whuanle/nsh_maomiui"
documentation = "https://docs.whuanle.cn/zh/nsh__maomiui/"
keywords = ["nshm", "nsh", "ui", "tsx", "maomi"]
categories = ["gui"]

[lib]
path = "lib.rs"
"@ | Set-Content "$stage/Cargo.toml"
    '#![doc = include_str!("README.md")]' | Set-Content "$stage/lib.rs"
    @'
# NAME_HERE

SUMMARY_HERE.

This crate distributes a TypeScript or TSX module for Native Shell. Install it in an NSH app with NSH NSH_MINIMUM or later.

```sh
nsh add SPEC_HERE
```

USAGE_HERE

[Documentation](https://docs.whuanle.cn/zh/nsh__maomiui/) · [Source and examples](https://github.com/whuanle/nsh_maomiui)
'@.Replace('NAME_HERE',$name).Replace('SUMMARY_HERE',$summary[$kind]).Replace('NSH_MINIMUM',$minimumNSH).Replace('SPEC_HERE',($name + '@=' + $pkg.version)).Replace('USAGE_HERE',$usage) | Set-Content "$stage/README.md"
    Push-Location $stage
    try {
        cargo publish --dry-run --registry crates-io
        if ($LASTEXITCODE) { throw "Failed preflight for $name" }
    } finally { Pop-Location }
}
