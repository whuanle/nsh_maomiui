#Requires -Version 7.0
# The bundled poster, the paused picture and the end frame are different.
# Check the sun's final position and the playback time from the midpoint.
[CmdletBinding()]
param([ValidateSet('windows','web')][string]$Target = 'windows')

$ErrorActionPreference = 'Stop'
if (-not $IsWindows) { throw 'Frame inspection requires Windows System.Drawing.' }
Add-Type -AssemblyName System.Drawing
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    $out = "output/verification/video/$Target-frames"
    New-Item -ItemType Directory -Path $out -Force | Out-Null
    foreach ($frame in 'start.png','end.png','pause.png','later.png') {
        if (Test-Path -LiteralPath "$out/$frame") { Remove-Item -LiteralPath "$out/$frame" }
    }
    $steps = @"
await app.setViewport(800,640)
await app.waitFor("640 × 360 · 6.0 秒")
await app.wait(650)
console.log("VIDEO_FRAME", JSON.stringify(app.layout("id:clip")))
await app.screenshot("$out/start.png")
const started = Date.now()
await app.press("id:seek")
await app.waitFor("已结束")
const elapsed = Date.now() - started
console.log("PLAYBACK_MS", elapsed)
if (elapsed < 2500 || elapsed > 5000) throw new Error("Unexpected playback time " + elapsed)
await app.wait(350)
await app.screenshot("$out/end.png")
await app.press("id:play")
await app.waitUntil(() => app.texts().some(t => t.endsWith(" / 6.0 秒") && parseFloat(t) >= 0.3 && parseFloat(t) < 3))
await app.press("id:play")
await app.waitFor("已暂停")
await app.wait(350)
await app.screenshot("$out/pause.png")
await app.wait(800)
await app.screenshot("$out/later.png")
"@
    $log = $steps | nsh test cases/video-case.tsx --target $Target 2>&1
    $log | Set-Content "$out/steps.log"
    if ($LASTEXITCODE) { $log; throw 'Video steps failed' }
    $match = [regex]::Match(($log -join "`n"), 'VIDEO_FRAME (\{[^\r\n]+\})')
    if (!$match.Success) { throw 'Missing video bounds' }
    $rect = $match.Groups[1].Value | ConvertFrom-Json
    if ($rect.hidden -or $rect.clipped -or $rect.width -lt 300) { throw 'Video not visible' }
    foreach ($name in 'start','end') {
        $image = [Drawing.Bitmap]::new((Resolve-Path "$out/$name.png").Path)
        try {
            $hits = 0
            $center = if ($name -eq 'start') { @(0.56,0.49) } else { @(0.44,0.25) }
            foreach ($du in -0.04,0,0.04) {
                foreach ($dv in -0.07,0,0.07) {
                    $u = $center[0] + $du
                    $v = $center[1] + $dv
                    $pixel = $image.GetPixel(
                        [int](($rect.x + $rect.width * $u) * $image.Width / 800),
                        [int](($rect.y + $rect.height * $v) * $image.Height / 640))
                    if ($pixel.R -ge 230 -and $pixel.G -ge 195 -and $pixel.B -lt 190) { $hits++ }
                }
            }
            Write-Host "$Target $name sun samples $hits/9"
            if ($hits -lt 8) { throw "Unexpected frame at $name" }
        } finally { $image.Dispose() }
    }
    $pictures = @{}
    try {
        foreach ($name in 'start','end','pause','later') {
            $image = [Drawing.Bitmap]::new((Resolve-Path "$out/$name.png").Path)
            $pictures[$name] = $image
        }
        $changed = 0
        $colors = [Collections.Generic.HashSet[int]]::new()
        foreach ($i in 1..39) {
            foreach ($j in 1..19) {
                $x = [int](($rect.x + $rect.width * $i / 40) * $pictures.pause.Width / 800)
                $y = [int](($rect.y + $rect.height * $j / 20) * $pictures.pause.Height / 640)
                $point = $pictures.pause.GetPixel($x,$y).ToArgb()
                [void]$colors.Add($point)
                if ($point -ne $pictures.later.GetPixel($x,$y).ToArgb()) { throw 'Video still moving after pause' }
                if ($pictures.start.GetPixel($x,$y).ToArgb() -ne $pictures.end.GetPixel($x,$y).ToArgb()) { $changed++ }
            }
        }
        if ($changed -lt 100 -or $colors.Count -lt 12) { throw 'Missing decoded picture' }
        Write-Host "$Target pause matched at 741 points. $changed poster samples changed by the end."
    } finally { foreach ($picture in $pictures.Values) { $picture.Dispose() } }
} finally { Pop-Location }
