#Requires -Version 7.0
# Run after the individual archives pass. Only assemble the exact workspace versions.
param(
    [Parameter(Mandatory)][string]$Work,
    [Parameter(Mandatory)][string]$OutputDirectory,
    [Parameter(Mandatory)][string[]]$Targets
)
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$workspace = (Get-Content -Raw "$repo/nsh.json" | ConvertFrom-Json -AsHashtable).dependencies
$core = Get-Content -Raw "$OutputDirectory/summary.json" | ConvertFrom-Json
$extensions = Get-Content -Raw "$OutputDirectory/extensions.json" | ConvertFrom-Json
$stage = New-Item -ItemType Directory "$Work/suite-stage"
$dependencies = [ordered]@{}
$packages = foreach ($name in $workspace.Keys) {
    $version = $workspace[$name].version.TrimStart('=')
    $archive = "$name-$version.zip"
    $file = Join-Path $OutputDirectory $archive
    $hash = (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash
    $expected = if ($name -eq 'maomi-ui') { $core.sha256 } else {
        ($extensions | Where-Object archive -CEQ $archive).sha256
    }
    if (!$expected -or $hash -cne $expected) { throw "Unverified archive $archive" }
    [IO.Compression.ZipFile]::ExtractToDirectory($file, $stage.FullName)
    $info = Get-Content -Raw "$stage/$name/nsh.json" | ConvertFrom-Json -AsHashtable
    if ($info.name -cne $name -or $info.version -cne $version) { throw "Package mismatch in $archive" }
    $dependencies[$name] = @{ version = "=$version"; path = "../$name" }
    [ordered]@{ name = $name; version = $version; archive = $archive; sha256 = $hash; entries = @($info.exports.Keys) }
}
$packages | ConvertTo-Json -Depth 4 | Set-Content "$stage/packages.json"
New-Item -ItemType Directory "$stage/docs/adr" -Force | Out-Null
foreach ($doc in '16-package-api-policy','packaging','motion','widgets','glass','ai-runtime',
          'adr/006-application-framework-layers','adr/008-design-extensions','adr/009-package-boundaries') {
    Copy-Item -LiteralPath "$repo/docs/$doc.md" -Destination "$stage/docs/$doc.md"
}
Copy-Item -LiteralPath "$repo/scripts/crates/LICENSE-MIT" -Destination $stage
(Get-Content -Raw "$repo/docs/offline-suite.md").Replace('](', '](docs/') | Set-Content "$stage/README.md" -NoNewline
Copy-Item -LiteralPath "$repo/CHANGELOG.md" -Destination $stage -Force
$app = New-Item -ItemType Directory "$stage/tools"
Copy-Item -LiteralPath "$repo/cases/kits-case.tsx" -Destination "$app/App.tsx"
Copy-Item -LiteralPath "$repo/cases/kits.tsx","$repo/cases/kits.css","$repo/cases/kits.css.ts","$repo/theme.json","$repo/examples/consumer/tsconfig.json" -Destination $app
Copy-Item -LiteralPath "$repo/examples/extensions/suite.spec.tsx" -Destination "$app/tools.test.tsx"
$manifest = Get-Content -Raw "$stage/consumer/nsh.json" | ConvertFrom-Json -AsHashtable
$manifest.name = 'Maomi Tools'
$manifest.id = 'cn.whuanle.maomi.tools'
$manifest.dependencies['maomi-ui-designs'] = $dependencies['maomi-ui-designs']
$manifest | ConvertTo-Json -Depth 5 | Set-Content "$app/nsh.json"

$archiveName = "maomi-ui-suite-$($core.version).zip"
$zip = Join-Path $Work $archiveName
[IO.Compression.ZipFile]::CreateFromDirectory($stage.FullName, $zip)
[IO.Compression.ZipFile]::ExtractToDirectory($zip, "$Work/suite")
Push-Location "$Work/suite/tools"
try {
    foreach ($mode in 'minimal','all') {
        if ($mode -eq 'all') {
            # Only the disposable test project opts in to all packages.
            $manifest.dependencies = $dependencies
            $manifest | ConvertTo-Json -Depth 5 | Set-Content nsh.json
        }
        nsh check | Out-Host
        if ($LASTEXITCODE) { throw "Suite $mode type check failed" }
        $lock = Get-Content -Raw nsh.lock | ConvertFrom-Json
        if (Compare-Object @($manifest.dependencies.Keys) @($lock.packages.name) -CaseSensitive) {
            throw "Suite $mode dependency mismatch"
        }
        foreach ($pkg in $lock.packages) {
            $dep = $dependencies[$pkg.name]
            if ($pkg.path -cne $dep.path -or "=$($pkg.version)" -cne $dep.version -or
                ($pkg.name -ne 'maomi-ui' -and ($pkg.dependencies -join ',') -cne 'maomi-ui')) {
                throw "Suite $mode dependency mismatch for $($pkg.name)"
            }
        }
        nsh build --release | Out-Host
        if ($LASTEXITCODE) { throw "Suite $mode build failed" }
        $hash = (Get-FileHash .nsh/out/bundle.js).Hash
        if ($mode -eq 'minimal') { $baseline = $hash }
        elseif ($hash -cne $baseline) { throw 'Installing unused extensions changed the tools bundle' }
    }
    Copy-Item -LiteralPath nsh.lock -Destination "$OutputDirectory/suite.lock"
    foreach ($target in $Targets) {
        $report = "$OutputDirectory/suite-$target.xml"
        $arguments = @('test', '--junit', $report)
        if ($target -ne 'headless') { $arguments += @('--target', $target) }
        nsh @arguments | Out-Host
        if ($LASTEXITCODE) { throw "Suite $target test failed" }
        $suite = ([xml](Get-Content -Raw $report)).testsuites
        if ([int]$suite.tests -ne 1 -or [int]$suite.failures -or [int]$suite.errors -or [int]$suite.skipped) {
            throw "Suite $target test incomplete"
        }
    }
    Copy-Item -LiteralPath $zip -Destination $OutputDirectory
    [ordered]@{
        archive = $archiveName; sha256 = (Get-FileHash $zip).Hash; packages = $packages
        tested = $Targets; toolsBundleSha256 = $baseline
    } | ConvertTo-Json -Depth 5 | Set-Content "$OutputDirectory/suite.json"
    Write-Host "Verified $archiveName"
} finally { Pop-Location }
