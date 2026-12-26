#Requires -Version 7.0
# Exercise the non-client area of this test's own NSH host. The NSH driver
# presses client controls only, and pressClose requires a system frame.
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
if (-not $IsWindows) { throw 'Requires Windows.' }
if (-not ('Maomi.WindowProbe' -as [type])) {
    Add-Type -TypeDefinition @'
using System;
using System.Text;
using System.Runtime.InteropServices;
namespace Maomi {
    public static class WindowProbe {
        delegate bool Visit(IntPtr hwnd, IntPtr data);
        [StructLayout(LayoutKind.Sequential)]
        struct Point { public int x, y; }
        [DllImport("user32.dll")] static extern bool EnumWindows(Visit visit, IntPtr data);
        [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr hwnd, out uint pid);
        [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern int GetWindowText(IntPtr hwnd, StringBuilder text, int count);
        [DllImport("user32.dll")] static extern bool ClientToScreen(IntPtr hwnd, ref Point point);
        [DllImport("user32.dll")] static extern uint GetDpiForWindow(IntPtr hwnd);
        [DllImport("user32.dll")] static extern bool PostMessage(IntPtr hwnd, int msg, IntPtr code, IntPtr point);
        [DllImport("user32.dll")] static extern IntPtr SendMessageTimeout(IntPtr hwnd, int msg, IntPtr code, IntPtr point, uint flags, uint timeout, out IntPtr result);
        [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr hwnd, int attr, out int value, int size);
        public static IntPtr Find(uint target, string title) {
            IntPtr found = IntPtr.Zero;
            EnumWindows((hwnd, _) => {
                GetWindowThreadProcessId(hwnd, out uint pid);
                if (pid != target) return true;
                var name = new StringBuilder(256);
                GetWindowText(hwnd, name, name.Capacity);
                if (name.ToString() != title) return true;
                found = hwnd;
                return false;
            }, IntPtr.Zero);
            return found;
        }
        public static int Material(IntPtr hwnd) {
            return DwmGetWindowAttribute(hwnd, 38, out int value, 4) == 0 ? value : -1;
        }
        public static void Drag(IntPtr hwnd, double x, double y) {
            var start = new Point();
            ClientToScreen(hwnd, ref start);
            Send(hwnd, 0xA1, 2, x, y);
            // The client receives the move and release after the caption takes capture.
            double scale = GetDpiForWindow(hwnd) / 96.0;
            int px = (int)Math.Round((x + 32) * scale);
            int py = (int)Math.Round((y + 24) * scale);
            var at = new IntPtr(px | (py << 16));
            var release = System.Threading.Tasks.Task.Run(() => {
                System.Threading.Thread.Sleep(120);
                return PostMessage(hwnd, 0x202, IntPtr.Zero, at);
            });
            SendMessageTimeout(hwnd, 0x200, new IntPtr(1), at, 2, 2000, out _);
            if (!release.Result) throw new Exception("Cannot deliver drag");
            var end = new Point();
            ClientToScreen(hwnd, ref end);
            Console.WriteLine($"Client moved from {start.x},{start.y} to {end.x},{end.y}");
            if (end.x <= start.x + 12 || end.y <= start.y + 8) throw new Exception("Drag did not move the window");
        }
        public static int Send(IntPtr hwnd, int msg, int code, double x, double y) {
            double scale = GetDpiForWindow(hwnd) / 96.0;
            var p = new Point { x = (int)Math.Round(x * scale), y = (int)Math.Round(y * scale) };
            if (!ClientToScreen(hwnd, ref p)) throw new Exception("Missing window");
            var at = new IntPtr((p.x & 65535) | (p.y << 16));
            if (SendMessageTimeout(hwnd, msg, new IntPtr(code), at, 2, 2000, out var result) == IntPtr.Zero)
                throw new Exception("Window did not respond");
            return result.ToInt32();
        }
    }
}
'@
}

Push-Location (Split-Path -Parent $PSScriptRoot)
$runner = $null
$dev = $null
try {
    $out = 'output/verification/window-chrome'
    New-Item -ItemType Directory -Force -Path $out | Out-Null
    @'
await app.setViewport(1120, 740)
const main = app.window("main")
const marker = (stage, ids) => {
  const points = {}
  for (const id of ids) {
    const rect = app.layout("id:" + id)
    points[id] = [rect.x + rect.width / 2, rect.y + rect.height / 2]
  }
  console.log("CHROME_" + stage, JSON.stringify(points))
}
await app.waitFor("id:main-titlebar")
await app.screenshot("output/verification/window-chrome/main.png")
marker("NORMAL", ["main-titlebar-drag","window-menu","toggle-sidebar","main-titlebar-minimize","main-titlebar-maximize","main-titlebar-close",
  ...["top","bottom","left","right","topLeft","topRight","bottomLeft","bottomRight"].map(edge => "main-resize-" + edge)])
await app.waitUntil(() => main.state()?.mode === "maximized" && app.shows("label:还原"), {timeout: 10000})
if (app.shows("id:main-resize-left")) throw new Error("Resize strip still mounted")
marker("ZOOM", ["main-titlebar-maximize"])
await app.waitUntil(() => main.state()?.mode === "normal" && app.shows("id:main-resize-left"))
marker("RESTORED", ["main-titlebar-minimize"])
await app.waitUntil(() => main.state()?.minimized === true)
marker("MIN", [])
await app.waitUntil(() => main.state()?.minimized === false)
await app.press("id:window-menu")
await app.press("Mica")
await app.wait(300)
marker("MICA", [])
await app.press("id:nav-showcase")
await app.type("id:playground-search", "CustomWindow")
await app.press("id:playground-match-CustomWindow")
await app.press("id:window-preview-open")
await app.waitFor("id:preview-titlebar-close")
await app.window("preview").screenshot("output/verification/window-chrome/preview.png")
marker("PREVIEW", ["preview-titlebar-close"])
await app.waitUntil(() => app.window("preview").state() === null)
'@ | Set-Content "$out/steps.js"
    $runner = Start-Process -FilePath (Get-Command nsh).Source -WindowStyle Hidden -PassThru -ArgumentList @(
        'test','App.tsx','--target','windows'
    ) -RedirectStandardInput "$out/steps.js" -RedirectStandardError "$out/events.log" -RedirectStandardOutput "$out/stdout.log"
    function Read-Step($name) {
        $limit = [DateTime]::UtcNow.AddSeconds(15)
        do {
            $line = Get-Content "$out/events.log","$out/stdout.log" | Where-Object { $_ -match "CHROME_$name (\{.*\})" } | Select-Object -Last 1
            if ($line -match "CHROME_$name (\{.*\})") { return $Matches[1] | ConvertFrom-Json -AsHashtable }
            if ($runner.WaitForExit(60)) { break }
        } while ([DateTime]::UtcNow -lt $limit)
        Get-Content "$out/events.log" -Tail 6 | Out-Host
        throw "Missing stage $name"
    }
    function Check-Hit($handle, $point, $expected) {
        $actual = [Maomi.WindowProbe]::Send($handle, 0x84, 0, $point[0], $point[1])
        if ($actual -ne $expected) { throw "Hit at $point was $actual, expected $expected" }
    }
    function Press-Caption($handle, $point, $code) {
        Check-Hit $handle $point $code
        foreach ($msg in 0xA1,0xA2) { [void][Maomi.WindowProbe]::Send($handle, $msg, $code, $point[0], $point[1]) }
    }
    $points = Read-Step 'NORMAL'
    $child = Get-Process -Name nsh-windows-host | Where-Object { $_.Parent.Id -eq $runner.Id } | Select-Object -First 1
    if (!$child) { throw 'Cannot identify the test host' }
    $hwnd = [Maomi.WindowProbe]::Find($child.Id, '运维工作台')
    if ($hwnd -eq [IntPtr]::Zero) { throw 'Cannot identify the main window' }
    $codes = @{
        'main-titlebar-drag'=2; 'window-menu'=1; 'toggle-sidebar'=1
        'main-titlebar-minimize'=8; 'main-titlebar-maximize'=9; 'main-titlebar-close'=20
        'main-resize-left'=10; 'main-resize-right'=11; 'main-resize-top'=12; 'main-resize-topLeft'=13
        'main-resize-topRight'=14; 'main-resize-bottom'=15; 'main-resize-bottomLeft'=16; 'main-resize-bottomRight'=17
    }
    foreach ($key in $codes.Keys) { Check-Hit $hwnd $points[$key] $codes[$key] }
    $acrylic = [Maomi.WindowProbe]::Material($hwnd)
    $drag = $points['main-titlebar-drag']
    [void][Maomi.WindowProbe]::Send($hwnd, 0xA3, 2, $drag[0], $drag[1])
    $zoom = Read-Step 'ZOOM'
    Press-Caption $hwnd $zoom['main-titlebar-maximize'] 9
    $restored = Read-Step 'RESTORED'
    Press-Caption $hwnd $restored['main-titlebar-minimize'] 8
    $null = Read-Step 'MIN'
    [void][Maomi.WindowProbe]::Send($hwnd, 0x112, 0xF120, 0, 0)
    $null = Read-Step 'MICA'
    $mica = [Maomi.WindowProbe]::Material($hwnd)
    $preview = Read-Step 'PREVIEW'
    $popup = [Maomi.WindowProbe]::Find($child.Id, '透明窗体')
    Press-Caption $popup $preview['preview-titlebar-close'] 20
    if (!$runner.WaitForExit(10000) -or $runner.ExitCode) { throw "Window test failed. See $out/events.log" }
    if ($acrylic -ge 0 -and ($acrylic -ne 3 -or $mica -ne 2)) { throw "Unexpected DWM materials $acrylic / $mica" }
    # NSH ignores WM_MOUSEMOVE in test mode. Use a separate development
    # host for the drag, with a free port to preserve other dev sessions.
    $listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, 0)
    $listener.Start()
    $port = $listener.LocalEndpoint.Port
    $listener.Stop()
    $dev = Start-Process -FilePath (Get-Command nsh).Source -WindowStyle Hidden -PassThru -ArgumentList @(
        'run','App.tsx','--port',$port,'--window-size','1120x740'
    ) -RedirectStandardError "$out/dev.log" -RedirectStandardOutput "$out/dev-stdout.log"
    $limit = [DateTime]::UtcNow.AddSeconds(15)
    $window = [IntPtr]::Zero
    do {
        $hostProcess = Get-Process -Name nsh-windows-host -ErrorAction SilentlyContinue |
            Where-Object { $_.Parent.Id -eq $dev.Id } | Select-Object -First 1
        if ($hostProcess) { $window = [Maomi.WindowProbe]::Find($hostProcess.Id, '运维工作台') }
        if ($dev.WaitForExit(150)) { break }
    } while ($window -eq [IntPtr]::Zero -and [DateTime]::UtcNow -lt $limit)
    if ($window -eq [IntPtr]::Zero) { throw "Cannot find the drag host. See $out/dev.log" }
    Check-Hit $window $drag 2
    [Maomi.WindowProbe]::Drag($window, $drag[0], $drag[1])
    Write-Host "Passed 14 hit tests, drag, double-click, restore, minimize and child close. DWM Acrylic=$acrylic Mica=$mica"
} finally {
    if ($dev -and !$dev.HasExited) { $dev.Kill($true) }
    if ($runner -and !$runner.HasExited) { $runner.Kill($true) }
    Pop-Location
}
