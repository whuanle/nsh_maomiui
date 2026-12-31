#Requires -Version 7.0
[CmdletBinding()]
param(
    [ValidateNotNullOrEmpty()]
    [ValidateSet('headless', 'windows', 'web', 'macos', 'linux')]
    [string[]]$Targets = @('headless'),
    [switch]$Extensions,
    [string]$OutputDirectory
)

$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$catalog = Import-PowerShellDataFile "$PSScriptRoot/extensions.psd1"
if ($OutputDirectory) {
    # A custom run is isolated from previous reports, even if the destination was mistyped.
    $output = (New-Item -Path $OutputDirectory -ItemType Directory).FullName
} else {
    $output = Join-Path $repo 'output/verification/package'
    New-Item -Path $output -ItemType Directory -Force | Out-Null
}
$directories = @(Get-ChildItem -LiteralPath "$repo/src/extensions" -Directory | ForEach-Object Name)
if (Compare-Object @($catalog.Keys) $directories -CaseSensitive) { throw 'Extension directories and extensions.psd1 differ' }
node "$PSScriptRoot/check-layers.mjs"
if ($LASTEXITCODE) { throw 'Package boundary check failed' }
$reportKinds = (@($catalog.Keys) + "suite" + "legacy" + "aurora" + "glass" + "motion" + "chat-ai" + "emoji" + "rich-editor" + "text-view") -join "|"
# Clear reports even if reading the manifest fails. Preserve other versions.
Get-ChildItem -LiteralPath $output -File | Where-Object {
    $_.Name -match '^(summary\.json|nsh\.lock|(?:check|build)\.log|(?:headless|windows|web|macos|linux)\.(?:xml|log))$' -or
        ($Extensions -and $_.Name -match "^(extensions\.json|(?:$reportKinds)(?:\.lock|-(?:headless|windows|web|macos|linux)\.xml))$")
} | ForEach-Object { Remove-Item -LiteralPath $_.FullName }
$manifest = Get-Content -LiteralPath "$repo/src/framework/nsh.json" -Raw | ConvertFrom-Json
if ($manifest.version -notmatch '^\d+\.\d+\.\d+-preview\.\d+$') { throw 'Expected a local preview version' }
$zip = Join-Path $output "maomi-ui-$($manifest.version).zip"
if (Test-Path -LiteralPath $zip) { Remove-Item -LiteralPath $zip }
if ($Extensions) {
    $legacy = $manifest.version.Replace('-preview.', '-legacy.')
    $archives = @("maomi-ui-$legacy.zip", "maomi-ui-suite-$($manifest.version).zip", "suite.json")
    foreach ($kind in $catalog.Keys) {
        $version = (Get-Content -Raw "$repo/src/extensions/$kind/nsh.json" | ConvertFrom-Json).version
        if ($version -notmatch '^\d+\.\d+\.\d+-preview\.\d+$') { throw "Invalid $kind preview version" }
        $archives += "maomi-ui-$kind-$version.zip"
    }
    foreach ($name in $archives) {
        $old = Join-Path $output $name
        if (Test-Path -LiteralPath $old) { Remove-Item -LiteralPath $old }
    }
}
$work = New-Item -ItemType Directory -Path (Join-Path ([IO.Path]::GetTempPath()) ("maomi-ui-" + [guid]::NewGuid().ToString('N')))
try {
    # Allow-list both trees. Never collect an editor backup, .nsh cache, or app sources by recursion.
    $package = New-Item -ItemType Directory -Path "$work/stage/maomi-ui" -Force
    $consumer = New-Item -ItemType Directory -Path "$work/stage/consumer"
    node "$PSScriptRoot/copy-framework.mjs" $package.FullName
    if ($LASTEXITCODE -ne 0) { throw 'Framework staging failed' }
    foreach ($file in 'nsh.json','tsconfig.json','App.tsx','Minimal.tsx','mac.styles.ts','Page.tsx','SettingsPage.tsx','OrdersPage.tsx','ShipDialog.tsx') {
        Copy-Item -LiteralPath "$repo/examples/consumer/$file" -Destination $consumer
    }
    # Only the standalone app should discover this test.
    Copy-Item -LiteralPath "$repo/examples/consumer/consumer.spec.tsx" -Destination "$consumer/consumer.test.tsx"
    Copy-Item -LiteralPath "$repo/theme.json" -Destination $consumer
    Copy-Item -LiteralPath "$repo/docs/packaging.md" -Destination "$work/stage/README.md"
    Copy-Item -LiteralPath "$repo/CHANGELOG.md" -Destination "$work/stage"
    # The archive places packaging.md at the root.
    $changes = Get-Content -Raw "$work/stage/CHANGELOG.md"
    $changes.Replace('](docs/packaging.md', '](README.md') | Set-Content "$work/stage/CHANGELOG.md" -NoNewline

    [IO.Compression.ZipFile]::CreateFromDirectory("$work/stage", "$work/preview.zip")
    [IO.Compression.ZipFile]::ExtractToDirectory("$work/preview.zip", "$work/unpacked")
    Push-Location "$work/unpacked/consumer"
    try {
        nsh check 2>&1 | Tee-Object -FilePath "$output/check.log"
        if ($LASTEXITCODE) { throw 'Standalone consumer type check failed' }
        Add-Content -LiteralPath "$output/check.log" -Value 'nsh check passed'
        $lock = Get-Content -Raw -LiteralPath nsh.lock | ConvertFrom-Json
        $module = $lock.packages[0]
        if ($lock.packages.Count -ne 1 -or $module.name -ne 'maomi-ui' -or
            $module.path -ne '../maomi-ui' -or $module.version -ne $manifest.version) {
            throw 'Expected exactly one local maomi-ui dependency'
        }
        Copy-Item -LiteralPath nsh.lock -Destination $output -Force
        nsh build --release 2>&1 | Tee-Object -FilePath "$output/build.log"
        if ($LASTEXITCODE) { throw 'Standalone consumer Release build failed' }
        $bundle = Get-Content -Raw -LiteralPath '.nsh/out/bundle.js'
        if ($bundle -cmatch '\b(EmojiPicker|TextView|RichEditor)\b' -or $catalog.Keys.Where({ $bundle -cmatch $catalog[$_].link }).Count) {
            throw 'Default consumer unexpectedly links an optional extension'
        }

        $reports = foreach ($target in $Targets) {
            $report = "$work/$target.xml"
            $arguments = @('test', '--junit', $report)
            if ($target -ne 'headless') { $arguments += @('--target', $target) }
            nsh @arguments 2>&1 | Tee-Object -FilePath "$output/$target.log" | Out-Host
            $code = $LASTEXITCODE
            $suite = if (Test-Path -LiteralPath $report) {
                Copy-Item -LiteralPath $report -Destination $output -Force
                ([xml](Get-Content -Raw -LiteralPath $report)).testsuites
            }
            [pscustomobject]@{
                target = $target
                tests = [int]$suite.tests
                failures = [int]$suite.failures
                errors = [int]$suite.errors
                skipped = [int]$suite.skipped
                exitCode = $code
            }
        }
        $reports | Format-Table
        foreach ($result in $reports) {
            if ($result.exitCode -or $result.tests -lt 7 -or $result.failures -or $result.errors -or $result.skipped) {
                throw "Standalone consumer tests failed or incomplete on $($result.target)"
            }
        }
        if ($Extensions) {
            & "$PSScriptRoot/verify-extensions.ps1" -Work $work.FullName -OutputDirectory $output -Targets $Targets
        }
        Copy-Item -LiteralPath "$work/preview.zip" -Destination $zip -Force
        [ordered]@{
            package = $manifest.name
            version = $manifest.version
            sha256 = (Get-FileHash -LiteralPath $zip).Hash
            nsh = nsh --version
            results = @($reports)
        } | ConvertTo-Json -Depth 4 | Set-Content -Encoding utf8 "$output/summary.json"
        if ($Extensions) {
            & "$PSScriptRoot/verify-suite.ps1" -Work $work.FullName -OutputDirectory $output -Targets $Targets
        }
        Write-Host "Verified $zip"
    } finally {
        Pop-Location
    }
} finally {
    $resolved = (Resolve-Path -LiteralPath $work).Path
    if ((Split-Path -Parent $resolved) -eq [IO.Path]::GetTempPath().TrimEnd([IO.Path]::DirectorySeparatorChar) -and
        (Split-Path -Leaf $resolved) -match '^maomi-ui-[0-9a-f]{32}$') {
        Remove-Item -LiteralPath $resolved -Recurse -Force
    }
}
