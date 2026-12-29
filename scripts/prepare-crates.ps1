#requires -Version 7.0
# Build isolated crates from the same file lists as verify-package.ps1. Never upload here.
param([Parameter(Mandatory)][string]$Destination)
$ErrorActionPreference = 'Stop'
$repo = Split-Path $PSScriptRoot -Parent
$root = (New-Item -ItemType Directory -Path $Destination).FullName
$catalog = Import-PowerShellDataFile "$PSScriptRoot/extensions.psd1"
$core = Get-Content -Raw "$repo/src/framework/nsh.json" | ConvertFrom-Json
$summary = @{
    core = 'TSX components, themes, routing and application services for Native Shell (NSH)'
    editor = 'Code editor and diff views for Maomi UI and Native Shell (NSH)'
    emoji = 'Emoji picker for Maomi UI and Native Shell (NSH)'
    plot = 'Charts and plotting components for Maomi UI and Native Shell (NSH)'
    'rich-editor' = 'Rich text editor and document extensions for Maomi UI and Native Shell (NSH)'
    shader = 'Shader effects and transitions for Maomi UI and Native Shell (NSH)'
    terminal = 'Terminal view for Maomi UI and Native Shell (NSH)'
    'text-view' = 'Text, Markdown and HTML document views for Maomi UI and Native Shell (NSH)'
    video = 'Video playback with platform fallbacks for Maomi UI and Native Shell (NSH)'
    webview = 'Embedded web view for Maomi UI and Native Shell (NSH)'
}
foreach ($kind in @('core') + @($catalog.Keys | Sort-Object)) {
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

Import application services from `maomi-ui/app`, runtime APIs from `maomi-ui/runtime`, and platform adapters from `maomi-ui/platform`.

Maomi UI code is MIT licensed. The JPEG encoder includes BSD-3-Clause code. See THIRD-PARTY-NOTICES.txt.
'@
    } else {
        $source = "$repo/src/extensions/$kind"
        $ext = Get-Content -Raw "$source/nsh.json" | ConvertFrom-Json
        $entry = $ext.exports.$name
        if ($entry -cnotmatch '^index\.tsx?$' -or $ext.dependencies.'maomi-ui' -ne "=$($core.version)" -or
            @($ext.dependencies.PSObject.Properties).Count -ne 1) { throw "Invalid extension $kind" }
        Copy-Item -LiteralPath "$source/nsh.json","$source/$entry" -Destination $stage
        $imports = Get-Content "$repo/examples/extensions/$kind.tsx" | Where-Object { $_.Contains('from "' + $name + '"') }
        if (!$imports) { throw "Missing example for $kind" }
        $usage = "This module depends on maomi-ui $($core.version) through nsh.json."
        if ($catalog[$kind].features.Count) {
            $usage += ' Add ' + ($catalog[$kind].features -join ', ') + ' to the features array in the app''s nsh.json.'
        }
        $usage += "`n`n" + '```tsx' + "`n$imports`n" + '```'
    }
    $pkg = Get-Content -Raw "$stage/nsh.json" | ConvertFrom-Json
    if ($pkg.name -cne $name -or $pkg.version -notmatch '^\d+\.\d+\.\d+(-preview\.\d+)?$') { throw "Invalid package $name" }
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

This crate distributes a TSX module for Native Shell. Install it in an NSH app with NSH NSH_MINIMUM or later.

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
