# PowerShell 7. Each case gets its own Windows host and log.
[CmdletBinding()]
param(
    [switch]$LongScroll,
    [switch]$PublishSnapshot
)
$ErrorActionPreference = 'Stop'
if (-not $IsWindows) { throw 'The native Windows host is required.' }
if ($LongScroll -and $PublishSnapshot) { throw 'The long-scroll probe is independent of the six-case report.' }
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    $root = if ($LongScroll) { 'output/verification/long-scroll' } else { 'output/verification/data-table' }
    New-Item -ItemType Directory -Path $root, '.nsh' -Force | Out-Null
    $entry = ".nsh/bench-$([guid]::NewGuid().ToString('N')).test.tsx"
    $envInfo = [ordered]@{
        utc = [DateTime]::UtcNow.ToString('o')
        base = git rev-parse --short HEAD
        dirty = [bool](git status --porcelain)
        nsh = nsh --version
        os = [System.Runtime.InteropServices.RuntimeInformation]::OSDescription
        arch = [System.Runtime.InteropServices.RuntimeInformation]::OSArchitecture.ToString()
        backend = 'NSH Windows --release --fps'
        cpu = (Get-CimInstance Win32_Processor).Name
        ramBytes = (Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory
        displays = @(Get-CimInstance Win32_VideoController | Where-Object CurrentHorizontalResolution | ForEach-Object {
            "$($_.Name) $($_.CurrentHorizontalResolution)x$($_.CurrentVerticalResolution)@$($_.CurrentRefreshRate)"
        })
        profileDpi = (Get-ItemProperty 'HKCU:\Control Panel\Desktop\WindowMetrics').AppliedDPI
        viewport = '1280x800'
        rowHeight = 28
        windowRows = 256
    }
    $runs = @()
    $details = @()
    $sizes = if ($LongScroll) { 100000 } else { 10000, 100000, 1000000 }
    foreach ($size in $sizes) {
        foreach ($variant in 'native', 'framework') {
            $name = "$variant-$size"
            Write-Host "Measuring $name"
            @"
import { test } from "nsh/test";
import { runBenchmark } from "../bench/data-table/driver";
test("$name", () => runBenchmark("../bench/data-table/scroll.fixture.tsx", "$variant", $size, $($LongScroll.IsPresent.ToString().ToLowerInvariant())), 160000);
"@ | Set-Content -Encoding utf8 $entry
            $log = "$root/$name.log"
            $runner = Start-Process -FilePath (Get-Command nsh).Source -WindowStyle Hidden -PassThru `
                -ArgumentList "test $entry --target windows --release --fps -v" `
                -RedirectStandardError $log -RedirectStandardOutput "$root/$name.stdout"
            $child = $null
            $peak = 0L
            $last = 0L
            while (-not $runner.WaitForExit(100)) {
                if (-not $child) {
                    $child = Get-Process -Name nsh-windows-host -ErrorAction SilentlyContinue |
                        Where-Object { $_.Parent.Id -eq $runner.Id } | Select-Object -First 1
                }
                if ($child -and -not $child.HasExited) {
                    $child.Refresh()
                    $peak = [Math]::Max($peak, $child.PeakWorkingSet64)
                    if ($child.WorkingSet64 -gt 0) { $last = $child.WorkingSet64 }
                }
            }
            $runner.WaitForExit()
            if ($runner.ExitCode -ne 0) { Get-Content $log -Tail 6; throw "Failed $name" }
            if (-not $child -or -not $child.WaitForExit(5000) -or $peak -le 0) { throw "Host monitoring failed for $name" }
            $phase = 'open'
            $samples = @()
            $result = $null
            foreach ($line in Get-Content $log) {
                if ($line -match 'BENCH_PHASE (\w+)') { $phase = $Matches[1] }
                if ($line -match 'BENCH_RESULT (\{.*\})') { $result = $Matches[1] | ConvertFrom-Json -AsHashtable }
                if ($line -match 'fps (\d+)/(\d+) frame ([\d.]+)/([\d.]+)/([\d.]+)/([\d.]+).* mem ([\d.]+) MB') {
                    $samples += [ordered]@{
                        phase = $phase; fps = [int]$Matches[1]; refresh = [int]$Matches[2]
                        mean = [double]$Matches[3]; p50 = [double]$Matches[4]; p95 = [double]$Matches[5]
                        max = [double]$Matches[6]; workingSetMB = [double]$Matches[7]
                    }
                }
            }
            $scroll = @($samples | Where-Object { $_.phase -match '^(short|series|long)' })
            if (-not $result -or -not $scroll.Count -or $result.rows -ne $size -or $result.variant -ne $variant) {
                throw "Invalid log $log"
            }
            # The Windows driver emits precision wheel deltas in points. 1120 / 28 = 40 rows.
            $expected = '40,80,120,160,200,240'
            if ($LongScroll) { $expected += ',1000,0' }
            $actual = $result.steps.start -join ','
            if ($actual -ne $expected) { throw "Unexpected first rows for $name ($actual), expected $expected" }
            foreach ($key in @($result.metrics.Keys)) { $result.metrics[$key] = [math]::Round($result.metrics[$key], 3) }
            foreach ($step in $result.steps) { $step.buildMs = [math]::Round($step.buildMs, 3) }
            $result.scrollP95MaxMs = ($scroll | ForEach-Object { $_.p95 } | Measure-Object -Maximum).Maximum
            $result.peakMB = [math]::Round($peak / 1e6, 2)
            $idle = @($samples | Where-Object { $_.phase -eq 'idle' })
            if (-not $idle.Count) { throw "No working set sample after unmount for $name" }
            $result.afterUnmountMB = $idle[-1].workingSetMB
            $result.lastBeforeExitMB = [math]::Round($last / 1e6, 2)
            $result.hostExited = $child.HasExited
            $runs += $result
            $result.samples = $samples
            $result | ConvertTo-Json -Depth 6 | Set-Content -Encoding utf8 "$root/$name.json"
            $details += $result | ConvertTo-Json -Depth 6 -Compress
            $result.Remove('samples')
            $result.Remove('steps')
        }
    }
    $summary = [ordered]@{ environment = $envInfo; runs = $runs } | ConvertTo-Json -Depth 6
    $summary | Set-Content -Encoding utf8 "$root/summary.json"
    $details | Set-Content -Encoding utf8 "$root/details.jsonl"
    if ($PublishSnapshot) {
        $details | Set-Content -Encoding utf8 bench/data-table/windows-details.jsonl
        "// Generated by scripts/bench-data-table.ps1 -PublishSnapshot`nexport const dataTableReport = $summary as const;" |
            Set-Content -Encoding utf8 bench/data-table/windows-results.ts
    }
} finally {
    if ($entry -and (Test-Path -LiteralPath $entry)) { Remove-Item -LiteralPath $entry }
    Pop-Location
}
