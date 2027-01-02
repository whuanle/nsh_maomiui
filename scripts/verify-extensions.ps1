#Requires -Version 7.0
# Invoked by verify-package.ps1 after the ordinary consumer passes.
param(
    [Parameter(Mandatory)][string]$Work,
    [Parameter(Mandatory)][string]$OutputDirectory,
    [Parameter(Mandatory)][ValidateSet('headless','windows','web','macos','linux')][string[]]$Targets
)

$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$core = Get-Content -Raw "$Work/stage/maomi-ui/nsh.json" | ConvertFrom-Json
$catalog = Import-PowerShellDataFile "$PSScriptRoot/extensions.psd1"
. "$PSScriptRoot/extension-package.ps1"
$kinds = @($catalog.Keys | Sort-Object)
$entries = @{}
foreach ($kind in $kinds) {
    $entries[$kind] = @(Get-MaomiExtensionFiles "$repo/src/extensions/$kind" $kind $catalog[$kind] $core.version)
}

# Each subpath gets its own consumer, reusing the archive of its owning package.
$probes = @{
    'bridge' = @{ package = 'webview'; features = @('webview'); link = 'maomi\.invoke'; exclude = 'RichEditor|webview\.Viewport|TermView'; check = @('id:bridge-status') }
    'browser' = @{ package = 'webview'; features = @('webview'); link = 'webview\.Viewport'; exclude = 'RichEditor|chat-send|TermView'; check = @('id:web-tab-1','id:web-address','id:browser-start') }
    'aurora' = @{ package = 'designs'; features = @(); link = '95fcd1'; exclude = 'aa3d24|designs\.(MotionView|GlassSurface)'; check = @('id:like','id:loader','id:progress') }
    'glass' = @{ package = 'designs'; features = @(); link = 'designs\.GlassSurface'; exclude = '95fcd1|aa3d24|designs\.(MotionView|LikeButton|Loader)'; check = @('id:glass-demo','Boarding') }
    'motion' = @{ package = 'designs'; features = @(); link = 'designs\.MotionView'; exclude = '95fcd1|aa3d24|designs\.(GlassSurface|LikeButton|Loader)'; check = @('id:motion-demo','Flight') }
    'emoji' = @{ features = @('emoji-picker'); link = 'EmojiPicker'; exclude = 'RichEditor|chat-send'; check = 'Recent 🐱' }
    'rich-editor' = @{ package = 'editor'; features = @('rich-editor'); link = 'RichEditor'; exclude = '\b(Editor|DiffView|TextView)\b'; check = @('Extension note','id:formatting-signature') }
    'text-view' = @{ package = 'editor'; features = @(); link = 'TextView'; exclude = '\b(Editor|DiffView|RichEditor)\b'; check = 'Extension document' }
    'chat-ai' = @{ package = 'chat'; features = @(); link = 'tool_conflict'; exclude = 'chat-send|chat-timeline|chat-thumbnail|TextView|maomi\.ai'; check = 'id:engine' }
}
$reports = foreach ($kind in $kinds + 'legacy' + @($probes.Keys)) {
    $probe = $probes[$kind]
    $root = "$Work/$kind"
    $stage = New-Item -ItemType Directory "$root/stage" -Force
    $app = New-Item -ItemType Directory "$root/project/app" -Force
    $manifest = Get-Content -Raw "$repo/examples/consumer/nsh.json" | ConvertFrom-Json -AsHashtable
    $dependencies = $manifest.dependencies
    if ($probe) {
        Copy-Item -Recurse -LiteralPath "$Work/stage/maomi-ui" -Destination "$root/project/maomi-ui"
        if ($probe.package) {
            $name = "maomi-ui-$($probe.package)"
            $zip = (Get-ChildItem -LiteralPath "$Work/$($probe.package)" -Filter '*.zip' -File).FullName
            [IO.Compression.ZipFile]::ExtractToDirectory($zip, "$root/project")
            $info = Get-Content -Raw "$root/project/$name/nsh.json" | ConvertFrom-Json
            $dependencies[$name] = @{ version = "=$($info.version)"; path = "../$name" }
        }
    } elseif ($kind -eq 'legacy') {
        $included = @($kinds | Where-Object { $catalog[$_].legacy -ne $false })
        $package = "$stage/maomi-ui"
        Copy-Item -Recurse -LiteralPath "$Work/stage/maomi-ui" -Destination $package
        Copy-Item -LiteralPath "$repo/scripts/legacy-platform.tsx" -Destination $package
        foreach ($adapter in $included) {
            # Keep relative imports intact without copying nested package manifests.
            $source = "$repo/src/extensions/$adapter"
            foreach ($file in $entries[$adapter]) {
                $dest = "$package/legacy/$adapter/$file"
                New-Item -ItemType Directory -Force -Path (Split-Path -Parent $dest) | Out-Null
                Copy-Item -LiteralPath "$source/$file" -Destination $dest
            }
            ('export * from "./legacy/' + $adapter + '/index";') | Set-Content "$package/$adapter.ts"
        }
        'export * from "./editor";', 'export * from "./legacy/editor/view";' | Set-Content "$package/editing.ts"
        'export * from "./legacy/editor/rich";', 'export * from "./ui/controls/emoji";' | Add-Content "$package/experimental.ts"
        $info = Get-Content -Raw "$package/nsh.json" | ConvertFrom-Json -AsHashtable
        $info.version = Get-MaomiLegacyVersion $core.version
        $info.exports.'maomi-ui/platform' = 'legacy-platform.tsx'
        $info.exports.'maomi-ui/editing' = 'editing.ts'
        $info.exports.'maomi-ui/plot' = 'plot.ts'
        $info | ConvertTo-Json -Depth 5 | Set-Content "$package/nsh.json"
        $dependencies.'maomi-ui'.version = "=$($info.version)"
    } else {
        $included = @($kind)
        $name = "maomi-ui-$kind"
        $package = New-Item -ItemType Directory "$stage/$name"
        Copy-MaomiExtension "$repo/src/extensions/$kind" $package.FullName $entries[$kind]
        $info = Get-Content -Raw "$package/nsh.json" | ConvertFrom-Json
        $dependencies[$name] = @{ version = "=$($info.version)"; path = "../$name" }
        Copy-Item -Recurse -LiteralPath "$Work/stage/maomi-ui" -Destination "$root/project/maomi-ui"
    }
    if ($probe) {
        $manifest.features = $probe.features
    } else {
        $manifest.features = @($included | ForEach-Object { $catalog[$_].features })
        if ($kind -eq 'legacy') { $manifest.features += @('rich-editor','emoji-picker') }
        $zip = "$root/$($info.name)-$($info.version).zip"
        [IO.Compression.ZipFile]::CreateFromDirectory($stage.FullName, $zip)
        [IO.Compression.ZipFile]::ExtractToDirectory($zip, "$root/project")
    }
    $manifest | ConvertTo-Json -Depth 5 | Set-Content "$app/nsh.json"
    Copy-Item -LiteralPath "$repo/examples/extensions/$kind.tsx" -Destination "$app/App.tsx"
    if ($kind -eq 'video') { Copy-Item -LiteralPath "$repo/cases/media/dawn.mp4" -Destination $app }
    Copy-Item -LiteralPath "$repo/examples/consumer/tsconfig.json","$repo/theme.json" -Destination $app
    Push-Location $app
    try {
        nsh check | Out-Host
        if ($LASTEXITCODE) { throw "$kind consumer type check failed" }
        $lock = Get-Content -Raw nsh.lock | ConvertFrom-Json
        if (Compare-Object @($dependencies.Keys) @($lock.packages.name)) { throw "$kind dependency mismatch" }
        nsh build --release | Out-Host
        if ($LASTEXITCODE) { throw "$kind consumer build failed" }
        $bundle = Get-Content -Raw '.nsh/out/bundle.js'
        if ($probe) {
            if ($bundle -cnotmatch $probe.link -or $bundle -cmatch $probe.exclude) {
                throw "Unexpected linkage for $kind"
            }
        } else {
            foreach ($adapter in $kinds) {
                if (($bundle -cmatch $catalog[$adapter].link) -ne ($adapter -in $included)) {
                    throw "Unexpected linkage for $adapter in $kind"
                }
            }
            if ($kind -ne 'legacy' -and $bundle -cmatch 'EmojiPicker|RichEditor(?!\s*:\s*\{\s*class\s*:)') {
                throw "Unexpected optional control in $kind"
            }
        }
        foreach ($target in $Targets) {
            $selectors = if ($probe) {
                $probe.check
            } else {
                $checks = if ($kind -eq 'legacy') { 'webview','terminal' } else { $kind }
                foreach ($key in $checks) {
                    $spec = $catalog[$key]
                    if ($spec[$target]) { $spec[$target] } else { $spec.check }
                }
            }
            $expected = ConvertTo-Json -InputObject @($selectors) -Compress
            @"
import { open, test } from "nsh/test";
test("$kind mounts the requested adapters on $target", async () => {
  const app = await open("./App.tsx", { platform: "windows", width: 680, height: 480 });
  for (const selector of $expected) await app.waitFor(selector);
});
"@ | Set-Content 'consumer.test.tsx'
            $report = "$OutputDirectory/$kind-$target.xml"
            $arguments = @('test', '--junit', $report)
            if ($target -ne 'headless') { $arguments += @('--target', $target) }
            nsh @arguments | Out-Host
            if ($LASTEXITCODE) { throw "$kind $target consumer test failed" }
            $suite = ([xml](Get-Content -Raw $report)).testsuites
            if ([int]$suite.tests -ne 1 -or [int]$suite.failures -or [int]$suite.errors -or [int]$suite.skipped) {
                throw "$kind $target consumer test incomplete"
            }
        }
        if ($kind -eq 'designs') {
            if ($bundle -cnotmatch 'aa3d24' -or $bundle -cmatch '95fcd1') { throw 'Paper must load without Aurora' }
            @'
import { mount } from "nsh";
import { Window } from "maomi-ui/platform";
import { Loader } from "maomi-ui-designs";
mount(() => <Window id="main"><Loader /></Window>);
'@ | Set-Content 'LoaderOnly.tsx'
            nsh build --release LoaderOnly.tsx -o .nsh/loader | Out-Host
            if ($LASTEXITCODE) { throw "Loader-only build failed" }
            $loader = Get-Content -Raw '.nsh/loader/bundle.js'
            if ($loader -cnotmatch 'designs\.Loader' -or
                $loader -cmatch 'designs\.(LikeButton|FavoriteButton|CopyButton|TypingIndicator|ProgressRing|MotionView|GlassSurface|desktop)|95fcd1|aa3d24|clipboard|soft-fade|liquid-glass') {
                throw "Unexpected controls, presets or clipboard adapter in Loader-only build"
            }
        }
        Copy-Item -LiteralPath nsh.lock -Destination "$OutputDirectory/$kind.lock" -Force
        if ($probe) { continue }
        [ordered]@{ archive = Split-Path -Leaf $zip; sha256 = (Get-FileHash $zip).Hash; packages = @($lock.packages.name); tested = $Targets }
    } finally {
        Pop-Location
    }
}
foreach ($kind in $kinds + 'legacy') {
    Copy-Item -Path "$Work/$kind/*.zip" -Destination $OutputDirectory -Force
}
$reports | ConvertTo-Json -Depth 4 | Set-Content "$OutputDirectory/extensions.json"
