# Run from any directory with PowerShell 7. Outputs are local to this checkout.
[CmdletBinding()]
param(
    [ValidateNotNullOrEmpty()]
    [ValidateSet('headless', 'windows', 'web', 'macos', 'linux')]
    [string[]]$Targets = @('headless'),
    [switch]$Screenshots
)

$ErrorActionPreference = 'Stop'
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    $root = 'output/verification'
    New-Item -ItemType Directory -Path $root -Force | Out-Null
    # The environment and JUnit files below describe this run only. Preserve
    # independent reports (e.g. the package and window-cycle directories).
    Get-ChildItem -LiteralPath $root -File | Where-Object {
        $_.Name -match '^(summary\.json|environment\.json|(?:check|build)\.log|(?:headless|windows|web|macos|linux)\.(?:xml|log))$'
    } | ForEach-Object { Remove-Item -LiteralPath $_.FullName }
    $metadata = [ordered]@{
        utc = [DateTime]::UtcNow.ToString('o')
        commit = git rev-parse HEAD
        dirty = [bool](git status --porcelain)
        nsh = nsh --version
        os = [System.Runtime.InteropServices.RuntimeInformation]::OSDescription
        arch = [System.Runtime.InteropServices.RuntimeInformation]::OSArchitecture.ToString()
        targets = $Targets
    }
    if ($IsWindows) {
        $metadata.cpu = (Get-CimInstance Win32_Processor).Name
        $metadata.ramBytes = (Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory
        $metadata.profileDpi = (Get-ItemProperty 'HKCU:\Control Panel\Desktop\WindowMetrics').AppliedDPI
        if ($metadata.profileDpi) { $metadata.profileScale = $metadata.profileDpi / 96 }
        $metadata.displays = @(Get-CimInstance Win32_VideoController | Where-Object CurrentHorizontalResolution | ForEach-Object {
            "$($_.Name) $($_.CurrentHorizontalResolution)x$($_.CurrentVerticalResolution)@$($_.CurrentRefreshRate)"
        })
    }
    $metadata | ConvertTo-Json | Set-Content -Encoding utf8 "$root/environment.json"

    node "$PSScriptRoot/check-layers.mjs"
    if ($LASTEXITCODE -ne 0) { throw 'Framework boundary check failed' }
    nsh check 2>&1 | Tee-Object -FilePath "$root/check.log"
    if ($LASTEXITCODE -ne 0) { throw 'NSH type check failed' }
    Add-Content -LiteralPath "$root/check.log" -Value 'nsh check passed'
    nsh build --release 2>&1 | Tee-Object -FilePath "$root/build.log"
    if ($LASTEXITCODE -ne 0) { throw 'NSH release build failed' }
    # Build with the editor's own manifest so Gallery dependencies cannot hide missing packages or assets.
    nsh check apps/theme-studio 2>&1 | Tee-Object -FilePath "$root/theme-studio-check.log"
    if ($LASTEXITCODE -ne 0) { throw 'Theme Studio type check failed' }
    nsh build --release apps/theme-studio -o apps/theme-studio/.nsh/out 2>&1 | Tee-Object -FilePath "$root/theme-studio-build.log"
    if ($LASTEXITCODE -ne 0) { throw 'Theme Studio release build failed' }

    $failed = @()
    $reports = @()
    foreach ($target in $Targets) {
        $report = "$root/$target.xml"
        $arguments = @('test', '--junit', $report)
        if ($target -ne 'headless') { $arguments += @('--target', $target) }
        nsh @arguments 2>&1 | Tee-Object -FilePath "$root/$target.log"
        $exitCode = $LASTEXITCODE
        $suite = if (Test-Path -LiteralPath $report) {
            ([xml](Get-Content -Raw -Encoding utf8 -LiteralPath $report)).testsuites
        }
        $reports += [pscustomobject]@{
            target = $target
            tests = [int]$suite.tests
            failures = [int]$suite.failures
            errors = [int]$suite.errors
            skipped = [int]$suite.skipped
            exitCode = $exitCode
        }
        if ($exitCode -ne 0 -or [int]$suite.tests -eq 0 -or [int]$suite.failures -or [int]$suite.errors -or [int]$suite.skipped) {
            $failed += $target
        }
    }
    $reports | Format-Table
    ConvertTo-Json -InputObject $reports | Set-Content -Encoding utf8 "$root/summary.json"
    if ($Screenshots) { & "$PSScriptRoot/capture-windows.ps1" -AllPages -ShowcaseMatrix }
    if ($failed.Count) { throw "Failed NSH targets: $($failed -join ', ')" }
} finally {
    Pop-Location
}
