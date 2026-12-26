#Requires -Version 7.0
# The opening frame, the bundled poster and the end frame are different.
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
    foreach ($frame in 'start.png','end.png') {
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
            foreach ($u in 0.40,0.44,0.48) {
                foreach ($v in 0.18,0.25,0.32) {
                    $pixel = $image.GetPixel(
                        [int](($rect.x + $rect.width * $u) * $image.Width / 800),
                        [int](($rect.y + $rect.height * $v) * $image.Height / 640))
                    if ($pixel.R -ge 230 -and $pixel.G -ge 195 -and $pixel.B -lt 190) { $hits++ }
                }
            }
            Write-Host "$Target $name sun samples $hits/9"
            if (($name -eq 'start' -and $hits -gt 0) -or ($name -eq 'end' -and $hits -lt 8)) {
                throw "Unexpected frame at $name"
            }
        } finally { $image.Dispose() }
    }
} finally { Pop-Location }
