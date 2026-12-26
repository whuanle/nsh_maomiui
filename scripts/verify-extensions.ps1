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
$reports = foreach ($kind in 'webview','terminal','legacy') {
    $root = "$Work/$kind"
    $stage = New-Item -ItemType Directory "$root/stage" -Force
    $app = New-Item -ItemType Directory "$root/project/app" -Force
    $manifest = Get-Content -Raw "$repo/examples/consumer/nsh.json" | ConvertFrom-Json -AsHashtable
    $dependencies = $manifest.dependencies
    if ($kind -eq 'legacy') {
        # Only the migration build includes both adapters and the old string probes.
        $package = "$stage/maomi-ui"
        Copy-Item -Recurse -LiteralPath "$Work/stage/maomi-ui" -Destination $package
        Copy-Item -LiteralPath "$repo/scripts/legacy-platform.tsx" -Destination $package
        foreach ($adapter in 'webview','terminal') {
            Copy-Item -LiteralPath "$repo/src/extensions/$adapter/index.ts" -Destination "$package/$adapter.ts"
        }
        $info = Get-Content -Raw "$package/nsh.json" | ConvertFrom-Json
        $info.version = $core.version.Replace('-preview.', '-legacy.')
        $info.exports.'maomi-ui/platform' = 'legacy-platform.tsx'
        $info | ConvertTo-Json -Depth 5 | Set-Content "$package/nsh.json"
        $dependencies.'maomi-ui'.version = "=$($info.version)"
    } else {
        $name = "maomi-ui-$kind"
        $package = New-Item -ItemType Directory "$stage/$name"
        foreach ($file in 'nsh.json','index.ts') {
            Copy-Item -LiteralPath "$repo/src/extensions/$kind/$file" -Destination $package
        }
        $info = Get-Content -Raw "$package/nsh.json" | ConvertFrom-Json
        if ($info.name -ne $name -or $info.dependencies) { throw "Unexpected dependencies or name in $kind" }
        $dependencies[$name] = @{ version = "=$($info.version)"; path = "../$name" }
        Copy-Item -Recurse -LiteralPath "$Work/stage/maomi-ui" -Destination "$root/project/maomi-ui"
    }
    $manifest.features = @(
        if ($kind -ne 'terminal') { 'webview' }
        if ($kind -ne 'webview') { 'term' }
    )
    $zip = "$root/$($info.name)-$($info.version).zip"
    [IO.Compression.ZipFile]::CreateFromDirectory($stage.FullName, $zip)
    [IO.Compression.ZipFile]::ExtractToDirectory($zip, "$root/project")
    $manifest | ConvertTo-Json -Depth 5 | Set-Content "$app/nsh.json"
    Copy-Item -LiteralPath "$repo/examples/extensions/$kind.tsx" -Destination "$app/App.tsx"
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
        if (($bundle -cmatch 'WebView|\bwebview\b') -ne ($kind -ne 'terminal') -or
            ($bundle -cmatch 'Terminal') -ne ($kind -ne 'webview')) { throw "Wrong linked controls in $kind" }
        foreach ($target in $Targets) {
            # Headless mounts the view but does not load the document.
            $preview = if ($target -eq 'headless') { 'id:page' } else { 'Preview loaded' }
            @"
import { open, test } from "nsh/test";
test("$kind mounts the requested adapters on $target", async () => {
  const app = await open("./App.tsx", { platform: "windows", width: 680, height: 480 });
  if (["webview", "legacy"].includes("$kind")) await app.waitFor("$preview");
  if (["terminal", "legacy"].includes("$kind")) await app.waitFor("id:log");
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
        Copy-Item -LiteralPath nsh.lock -Destination "$OutputDirectory/$kind.lock" -Force
        [ordered]@{ archive = Split-Path -Leaf $zip; sha256 = (Get-FileHash $zip).Hash; packages = @($lock.packages.name); tested = $Targets }
    } finally {
        Pop-Location
    }
}
foreach ($kind in 'webview','terminal','legacy') {
    Copy-Item -Path "$Work/$kind/*.zip" -Destination $OutputDirectory -Force
}
$reports | ConvertTo-Json -Depth 4 | Set-Content "$OutputDirectory/extensions.json"
