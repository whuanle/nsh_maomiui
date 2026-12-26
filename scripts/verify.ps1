# Run from any directory with PowerShell 7. Outputs are local to this checkout.
[CmdletBinding()]
param(
    [ValidateSet('headless', 'windows', 'web', 'macos', 'linux')]
    [string[]]$Targets = @('headless'),
    [switch]$Screenshots
)

$ErrorActionPreference = 'Stop'
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    $root = 'output/verification'
    New-Item -ItemType Directory -Path $root -Force | Out-Null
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

    nsh check
    if ($LASTEXITCODE -ne 0) { throw 'NSH type check failed' }
    nsh build --release
    if ($LASTEXITCODE -ne 0) { throw 'NSH release build failed' }

    $failed = @()
    foreach ($target in $Targets) {
        $arguments = @('test', '--junit', "$root/$target.xml")
        if ($target -ne 'headless') { $arguments += @('--target', $target) }
        nsh @arguments 2>&1 | Tee-Object -FilePath "$root/$target.log"
        if ($LASTEXITCODE -ne 0) { $failed += $target }
    }
    if ($Screenshots) { & "$PSScriptRoot/capture-windows.ps1" -AllPages -ShowcaseMatrix }
    if ($failed.Count) { throw "Failed NSH targets: $($failed -join ', ')" }
} finally {
    Pop-Location
}
