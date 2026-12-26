#Requires -Version 7.0
[CmdletBinding()]
param([ValidateRange(3, 1000)][int]$Cycles = 100)

$ErrorActionPreference = 'Stop'
if (-not $IsWindows) { throw 'Requires the NSH Windows development host.' }
$entry = $null
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    $run = 'output/verification/window-cycle/' + (Get-Date -Format 'yyyyMMdd-HHmmss-fff')
    New-Item -ItemType Directory -Path $run | Out-Null
    New-Item -ItemType Directory -Path '.nsh' -Force | Out-Null
    $entry = ".nsh/cycles-$([guid]::NewGuid().ToString('N')).test.tsx"
    $meta = [ordered]@{
        utc = [DateTime]::UtcNow.ToString('o')
        commit = git rev-parse HEAD
        dirty = [bool](git status --porcelain)
        nsh = nsh --version
        os = [System.Runtime.InteropServices.RuntimeInformation]::OSDescription
        cpu = (Get-CimInstance Win32_Processor).Name
        ramBytes = (Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory
        profileDpi = (Get-ItemProperty 'HKCU:\Control Panel\Desktop\WindowMetrics').AppliedDPI
        backend = 'Windows --release'
        cycles = $Cycles
    }
    $meta | ConvertTo-Json | Set-Content "$run/environment.json"
    @"
import { test } from "nsh/test";
import { runWindowCycles } from "../bench/window-cycle";
test("editor cycles", () => runWindowCycles("../tests/order-editor.fixture.tsx", $Cycles), $(30000 + 10000 * $Cycles));
"@ | Set-Content -LiteralPath $entry
    Write-Host "Running $Cycles cycles. Logs in $run"
    $runner = Start-Process -FilePath (Get-Command nsh).Source -WindowStyle Hidden -PassThru -ArgumentList @(
        'test', $entry, '--target', 'windows', '--release', '-v', '--junit', "$run/report.xml"
    ) -RedirectStandardError "$run/host.log" -RedirectStandardOutput "$run/stdout.log"
    $child = $null
    $samples = [Collections.Generic.List[object]]::new()
    while (-not $runner.WaitForExit(100)) {
        if (-not $child) {
            $child = Get-Process -Name nsh-windows-host -ErrorAction SilentlyContinue |
                Where-Object { $_.Parent.Id -eq $runner.Id } | Select-Object -First 1
        }
        if ($child) {
            $child.Refresh()
            if ($child.HasExited) { continue }
            try {
                $samples.Add([pscustomobject]@{
                    ms = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
                    privateMiB = [Math]::Round($child.PrivateMemorySize64 / 1MB, 2)
                    workingSetMiB = [Math]::Round($child.WorkingSet64 / 1MB, 2)
                    handles = $child.HandleCount
                })
            } catch { if (-not $child.HasExited) { throw } }
        }
    }
    $runner.WaitForExit()
    $samples | Export-Csv "$run/samples.csv"
    if ($runner.ExitCode) { Get-Content "$run/host.log" -Tail 15; throw 'Window cycle test failed' }
    $suite = ([xml](Get-Content "$run/report.xml" -Raw)).testsuites
    if ([int]$suite.tests -ne 1 -or [int]$suite.failures -or [int]$suite.errors -or [int]$suite.skipped) {
        throw 'Incomplete test run'
    }
    if (-not $child -or -not $child.WaitForExit(5000)) { throw 'Host exit could not be confirmed' }
    # The driver logs its wall time after one idle second and waits another
    # 300 ms. Match by time, even when NSH buffers the log until the test ends.
    $idle = @(foreach ($line in Get-Content "$run/host.log") {
        if ($line -notmatch 'CYCLE_IDLE (\d+) (\d+)') { continue }
        $time = [long]$Matches[2]
        $count = [int]$Matches[1]
        $sample = $samples.FindLast([Predicate[object]]{ param($s) $s.ms -le $time })
        if (!$sample -or ($time - $sample.ms) -gt 500) { throw "Missing idle sample at cycle $count" }
        [pscustomobject]@{
            cycles = $count
            privateMiB = $sample.privateMiB
            workingSetMiB = $sample.workingSetMiB
            handles = $sample.handles
        }
    })
    $expected = @(0; for ($i = 10; $i -lt $Cycles; $i += 10) { $i }; $Cycles)
    if (($idle.cycles -join ',') -ne ($expected -join ',')) { throw 'Missing cycle checkpoints' }
    $idle | Format-Table
    [ordered]@{
        cycles = $Cycles
        hostExited = $child.HasExited
        idle = $idle
        peakSampledPrivateMiB = ($samples | Measure-Object privateMiB -Maximum).Maximum
    } | ConvertTo-Json -Depth 4 | Set-Content "$run/summary.json"
} finally {
    if ($entry -and (Test-Path -LiteralPath $entry)) { Remove-Item -LiteralPath $entry }
    Pop-Location
}
