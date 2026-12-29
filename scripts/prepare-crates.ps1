#requires -Version 7.0
# Build isolated crates from the same file lists as verify-package.ps1. Never upload here.
param([Parameter(Mandatory)][string]$Destination, [switch]$AiOnly)
$ErrorActionPreference = 'Stop'
$repo = Split-Path $PSScriptRoot -Parent
$root = (New-Item -ItemType Directory -Path $Destination).FullName
$catalog = Import-PowerShellDataFile "$PSScriptRoot/extensions.psd1"
$core = Get-Content -Raw "$repo/src/framework/nsh.json" | ConvertFrom-Json
$summary = @{
    'maomi-ai' = 'Headless agent runtime, streaming protocols and frontend tools for Native Shell (NSH)'
    'maomi-ui-chat' = 'Chat timeline, composer, attachments and tool approvals for Maomi UI and Native Shell (NSH)'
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
$ai = @{
    'maomi-ai' = 'ai'
    'maomi-ui-chat' = 'ai-ui'
}
$packages = @('maomi-ai', 'maomi-ui-chat')
if (!$AiOnly) { $packages = @('core') + @($catalog.Keys | Sort-Object) + $packages }
foreach ($kind in $packages) {
    $main = $kind -eq 'core'
    $name = if ($main) { 'maomi-ui' } elseif ($ai[$kind]) { $kind } else { "maomi-ui-$kind" }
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
    } elseif ($ai[$kind]) {
        $source = "$repo/src/$($ai[$kind])"
        Copy-Item -LiteralPath "$source/nsh.json" -Destination $stage
        Get-ChildItem -LiteralPath $source -File | Where-Object Extension -In '.ts','.tsx' |
            Copy-Item -Destination $stage
        if ($kind -eq 'maomi-ai') {
            $usage = @'
This is a TypeScript package for NSH. It has no UI dependency. Register tools and execute them locally or connect to AG-UI, MoAI, MoAI BI, OpenAI, Claude or Gemini using a profile.

```ts
import { createAgentRuntime } from "maomi-ai"
import { agUi } from "maomi-ai/protocols"

const engine = createAgentRuntime()
const page = engine.bindSurface({
  scope: "demo", resource: "report-1", surface: "reports",
  revision: () => 1, tools: [],
})
const profile = agUi({ endpoint: "https://example.com/agent" })
const job = engine.start({ target: page.id, profile, threadId: "report", prompt: "Summarize" })
```

Use an absolute endpoint for native clients. Import storage adapters from `maomi-ai/storage`. Only expose authorized operations and data to a model.
'@
        } else {
            $chat = Get-Content -Raw "$stage/nsh.json" | ConvertFrom-Json
            foreach ($dep in 'ai','framework','extensions/text-view') {
                $manifest = Get-Content -Raw "$repo/src/$dep/nsh.json" | ConvertFrom-Json
                if ($chat.dependencies.($manifest.name) -cne "=$($manifest.version)") { throw "Wrong dependency $dep" }
            }
            $usage = @'
This package depends on `maomi-ai`, `maomi-ui` and `maomi-ui-text-view` through nsh.json. Merge the Maomi UI theme into the application theme. Add `maomi-ai` directly if your app imports the protocol profiles.

```tsx
import { ChatPanel } from "maomi-ui-chat"
import { type ChatView } from "maomi-ui-chat/runtime"

export function Assistant(props: { view: ChatView }) {
  return <ChatPanel view={props.view} placeholder="Ask a question" />
}
```

Create the view with `bindChatView`. Configure suggestions, file uploads and approvals in the host application. Dispose the view when the panel unmounts.
'@
        }
        $usage += "`n`n[Runnable dashboard example](https://github.com/whuanle/nsh_maomiui/tree/main/examples/ai-assistant)"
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
