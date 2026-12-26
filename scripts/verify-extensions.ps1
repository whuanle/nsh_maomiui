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
$kinds = @($catalog.Keys | Sort-Object)
$entries = @{}
foreach ($kind in $kinds) {
    $name = "maomi-ui-$kind"
    $info = Get-Content -Raw "$repo/src/extensions/$kind/nsh.json" | ConvertFrom-Json
    $entry = $info.exports.$name
    if ($info.name -ne $name -or $entry -cnotmatch '^index\.tsx?$' -or
        @($info.exports.PSObject.Properties).Count -ne 1) { throw "Unexpected entry for $kind" }
    if ($kind -eq 'plot') {
        if (@($info.dependencies.PSObject.Properties).Count -ne 1 -or
            $info.dependencies.'maomi-ui' -ne "=$($core.version)") { throw 'Plot must use only the matching UI context' }
    } elseif ($info.dependencies) { throw "Unexpected dependencies for $kind" }
    $entries[$kind] = $entry
}

$reports = foreach ($kind in $kinds + 'legacy') {
    $root = "$Work/$kind"
    $stage = New-Item -ItemType Directory "$root/stage" -Force
    $app = New-Item -ItemType Directory "$root/project/app" -Force
    $manifest = Get-Content -Raw "$repo/examples/consumer/nsh.json" | ConvertFrom-Json -AsHashtable
    $dependencies = $manifest.dependencies
    if ($kind -eq 'legacy') {
        $included = $kinds
        $package = "$stage/maomi-ui"
        Copy-Item -Recurse -LiteralPath "$Work/stage/maomi-ui" -Destination $package
        Copy-Item -LiteralPath "$repo/scripts/legacy-platform.tsx" -Destination $package
        foreach ($adapter in $kinds) {
            $extension = [IO.Path]::GetExtension($entries[$adapter])
            Copy-Item -LiteralPath "$repo/src/extensions/$adapter/$($entries[$adapter])" -Destination "$package/$adapter$extension"
        }
        'export * from "./editor";', 'export * from "./text-view";' | Set-Content "$package/editing.ts"
        'export * from "./rich-editor";', 'export * from "./emoji";' | Add-Content "$package/experimental.ts"
        $info = Get-Content -Raw "$package/nsh.json" | ConvertFrom-Json -AsHashtable
        $info.version = $core.version.Replace('-preview.', '-legacy.')
        $info.exports.'maomi-ui/platform' = 'legacy-platform.tsx'
        $info.exports.'maomi-ui/editing' = 'editing.ts'
        $info.exports.'maomi-ui/plot' = 'plot.tsx'
        $info | ConvertTo-Json -Depth 5 | Set-Content "$package/nsh.json"
        $dependencies.'maomi-ui'.version = "=$($info.version)"
    } else {
        $included = @($kind)
        $name = "maomi-ui-$kind"
        $package = New-Item -ItemType Directory "$stage/$name"
        foreach ($file in 'nsh.json',$entries[$kind]) {
            Copy-Item -LiteralPath "$repo/src/extensions/$kind/$file" -Destination $package
        }
        $info = Get-Content -Raw "$package/nsh.json" | ConvertFrom-Json
        $dependencies[$name] = @{ version = "=$($info.version)"; path = "../$name" }
        Copy-Item -Recurse -LiteralPath "$Work/stage/maomi-ui" -Destination "$root/project/maomi-ui"
    }
    $manifest.features = @($included | ForEach-Object { $catalog[$_].features })
    $zip = "$root/$($info.name)-$($info.version).zip"
    [IO.Compression.ZipFile]::CreateFromDirectory($stage.FullName, $zip)
    [IO.Compression.ZipFile]::ExtractToDirectory($zip, "$root/project")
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
        foreach ($adapter in $kinds) {
            if (($bundle -cmatch $catalog[$adapter].link) -ne ($adapter -in $included)) {
                throw "Unexpected linkage for $adapter in $kind"
            }
        }
        foreach ($target in $Targets) {
            $checks = if ($kind -eq 'legacy') { 'webview','terminal' } else { $kind }
            $selectors = foreach ($key in $checks) {
                $spec = $catalog[$key]
                if ($spec[$target]) { $spec[$target] } else { $spec.check }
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
        Copy-Item -LiteralPath nsh.lock -Destination "$OutputDirectory/$kind.lock" -Force
        [ordered]@{ archive = Split-Path -Leaf $zip; sha256 = (Get-FileHash $zip).Hash; packages = @($lock.packages.name); tested = $Targets }
    } finally {
        Pop-Location
    }
}
foreach ($kind in $kinds + 'legacy') {
    Copy-Item -Path "$Work/$kind/*.zip" -Destination $OutputDirectory -Force
}
$reports | ConvertTo-Json -Depth 4 | Set-Content "$OutputDirectory/extensions.json"
