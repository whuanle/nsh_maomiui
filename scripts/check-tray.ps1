#Requires -Version 7.0
# Query only the NSH host started by this test. This does not send mouse
# events or change taskbar preferences. An interactive Explorer is required.
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
if (-not $IsWindows) { throw 'Requires Windows Explorer.' }
if (-not ('Maomi.TrayProbe' -as [type])) {
    Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
namespace Maomi {
    public static class TrayProbe {
        [StructLayout(LayoutKind.Sequential)]
        struct IconId { public uint size; public IntPtr window; public uint uid; public Guid guid; }
        [StructLayout(LayoutKind.Sequential)]
        struct Rect { public int left, top, right, bottom; }
        delegate bool Visit(IntPtr hwnd, IntPtr data);
        [DllImport("user32.dll")] static extern bool EnumWindows(Visit visit, IntPtr data);
        [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr hwnd, out uint pid);
        [DllImport("shell32.dll")] static extern int Shell_NotifyIconGetRect(ref IconId icon, out Rect rect);
        public static int Count(uint target) {
            int windows = 0, icons = 0;
            bool ok = EnumWindows((hwnd, _) => {
                GetWindowThreadProcessId(hwnd, out uint pid);
                if (pid != target) return true;
                windows++;
                // NSH 0.11.1 (9b9260c), nsh-platform-windows/src/tray.rs: UID = 1.
                var icon = new IconId { size = (uint)Marshal.SizeOf<IconId>(), window = hwnd, uid = 1 };
                int hr = Shell_NotifyIconGetRect(ref icon, out Rect rect);
                if (hr >= 0 && rect.right > rect.left && rect.bottom > rect.top) icons++;
                return true;
            }, IntPtr.Zero);
            return ok && windows > 0 ? icons : -1;
        }
    }
}
'@
}

Push-Location (Split-Path -Parent $PSScriptRoot)
$entry = $null
$runner = $null
try {
    $out = 'output/verification/tray/shell-' + (Get-Date -Format 'yyyyMMdd-HHmmss-fff')
    New-Item -ItemType Directory -Path $out,'.nsh' -Force | Out-Null
    $entry = ".nsh/shell-$([guid]::NewGuid().ToString('N')).test.tsx"
    @'
import { open, test } from "nsh/test";
test("tray registration changes", async () => {
  const app = await open("../cases/tray-case.tsx", { platform: "windows", width: 560, height: 430 });
  await app.waitFor("id:tray-toggle");
  for (const step of ["initial", "enabled", "updated", "disabled", "reopened"]) {
    if (step !== "initial") await app.press(step === "updated" ? "id:tray-clock" : "id:tray-toggle");
    await app.wait(1100);
    console.log("TRAY_STATE", step, Date.now());
    await app.wait(300);
  }
}, 45000);
'@ | Set-Content -LiteralPath $entry
    $runner = Start-Process -FilePath (Get-Command nsh).Source -WindowStyle Hidden -PassThru -ArgumentList @(
        'test', $entry, '--target','windows','-v','--junit',"$out/events.xml"
    ) -RedirectStandardError "$out/events.log" -RedirectStandardOutput "$out/stdout.log"
    Write-Host "Recording icon registration in $out"
    $child = $null
    $elapsed = [Diagnostics.Stopwatch]::StartNew()
    $samples = [Collections.Generic.List[object]]::new()
    while (-not $runner.WaitForExit(120)) {
        if ($elapsed.Elapsed.TotalSeconds -gt 75) { throw 'Tray test exceeded 75 seconds' }
        if (!$child) {
            $child = Get-Process -Name nsh-windows-host -ErrorAction SilentlyContinue |
                Where-Object { $_.Parent.Id -eq $runner.Id } | Select-Object -First 1
        }
        if ($child -and !$child.HasExited) {
            $samples.Add([pscustomobject]@{
                ms = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
                count = [Maomi.TrayProbe]::Count($child.Id)
            })
        }
    }
    $runner.WaitForExit()
    $samples | Export-Csv "$out/samples.csv"
    if ($runner.ExitCode) { Get-Content "$out/events.log" -Tail 10; throw 'Tray interaction failed' }
    if (!$child -or !$child.WaitForExit(5000)) { throw 'Unable to verify host exit' }
    $expected = [ordered]@{ initial=0; enabled=1; updated=1; disabled=0; reopened=1 }
    $observed = @(foreach ($line in Get-Content "$out/events.log") {
        if ($line -notmatch 'TRAY_STATE (\w+) (\d+)') { continue }
        $step = $Matches[1]
        $ms = [long]$Matches[2]
        $sample = $samples.FindLast([Predicate[object]]{param($s) $s.ms -le $ms})
        if (!$sample -or $ms - $sample.ms -gt 500) { throw "No fresh sample for $step" }
        [pscustomobject]@{step=$step; expected=$expected[$step]; actual=$sample.count}
    })
    $observed | Format-Table
    if (($observed.step -join ',') -ne ($expected.Keys -join ',') -or
        ($observed | Where-Object { $_.actual -ne $_.expected })) { throw 'Unexpected tray icon registration' }
    [ordered]@{
        commit = git rev-parse HEAD
        dirty = [bool](git status --porcelain)
        nsh = nsh --version
        hostExited = $child.HasExited
        states = $observed
    } |
        ConvertTo-Json -Depth 4 | Set-Content "$out/summary.json"
} finally {
    # Only stop the test tree we started, never other running NSH sessions.
    if ($runner -and !$runner.HasExited) {
        $runner.Kill($true)
        [void]$runner.WaitForExit(5000)
    }
    if ($entry -and (Test-Path -LiteralPath $entry)) { Remove-Item -LiteralPath $entry }
    Pop-Location
}
