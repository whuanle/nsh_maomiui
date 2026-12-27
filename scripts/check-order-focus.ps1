#Requires -Version 7.0
# Inspect the actual outline outside each button in the light Windows theme.
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
if (-not $IsWindows) { throw 'Requires the NSH Windows development host.' }
Add-Type -AssemblyName System.Drawing

function Test-ButtonOutline($Bitmap, $Rect, $Window, $Ring) {
    if ($null -eq $Rect -or $Rect.hidden -or $Rect.clipped) { throw 'Missing or clipped button' }
    $sx = $Bitmap.Width / $Window.width
    $sy = $Bitmap.Height / $Window.height
    # Sample the middle half of each edge, away from the rounded corners.
    # Stay outside the button to exclude its fill and ordinary border.
    foreach ($edge in 'top','bottom','left','right') {
        $hits = 0
        foreach ($p in 0.25,0.375,0.5,0.625,0.75) {
            $x = [Math]::Floor(($Rect.x + $Rect.width * $p) * $sx)
            $y = [Math]::Floor(($Rect.y + $Rect.height * $p) * $sy)
            switch ($edge) {
                'top'    { $y = [Math]::Floor($Rect.y * $sy) - 1 }
                'bottom' { $y = [Math]::Ceiling(($Rect.y + $Rect.height) * $sy) }
                'left'   { $x = [Math]::Floor($Rect.x * $sx) - 1 }
                'right'  { $x = [Math]::Ceiling(($Rect.x + $Rect.width) * $sx) }
            }
            $pixel = $Bitmap.GetPixel($x, $y)
            if ([Math]::Abs($pixel.R - $Ring.R) -le 12 -and
                [Math]::Abs($pixel.G - $Ring.G) -le 12 -and
                [Math]::Abs($pixel.B - $Ring.B) -le 12) { $hits++ }
        }
        if ($hits -lt 4) { return $false }
    }
    return $true
}

Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    $out = 'output/verification/order-focus'
    New-Item -ItemType Directory -Path $out -Force | Out-Null
    $ring = [Drawing.ColorTranslator]::FromHtml((Get-Content theme.json -Raw | ConvertFrom-Json).cssVars.light.ring)
    $steps = @'
await app.setViewport(1280, 800)
for (const k of ["tab","tab","tab","tab","down"]) await app.keyboard.press(k)
await app.waitFor("role:cell[ORD-2026-1042]")
for (const k of ["tab","tab","tab","tab","tab","down","enter"]) await app.keyboard.press(k)
const input = "id:order-editor-customer"
await app.waitFor(input)
for (const k of ["end","backspace"]) await app.keyboard.press(k)
if (app.value(input) === "Northwind Studio") {
  for (const k of ["tab","end","backspace"]) await app.keyboard.press(k)
}
if (app.value(input) !== "Northwind Studi") throw new Error("Customer edit failed")
const panel = app.window("order-editor")
let index = 0
for (const key of ["tab","enter","tab","tab","shift+tab","shift+tab","escape"]) {
  await app.keyboard.press(key)
  const dialog = index > 0 && index < 6
  await app.waitFor("role:alertdialog", { state: dialog ? "shown" : "gone" })
  await app.wait(300)
  const buttons = dialog ? ["继续编辑","放弃"] : ["取消"]
  const rects = buttons.map(label => app.layout("label:" + label))
  const size = panel.state().contentBounds.size
  await panel.screenshot("output/verification/order-focus/" + index + ".png")
  console.log("RING_STEP", JSON.stringify({index, key, size, buttons, rects}))
  index++
}
'@
    $log = $steps | nsh test App.tsx --target windows 2>&1
    $log | Set-Content "$out/steps.log"
    if ($LASTEXITCODE) { $log; throw 'Keyboard input failed' }
    $expected = '取消','继续编辑','放弃','继续编辑','放弃','继续编辑','取消'
    $n = 0
    foreach ($line in $log) {
        if ($line -notmatch 'RING_STEP (\{.+\})') { continue }
        $step = $Matches[1] | ConvertFrom-Json
        if ($step.index -ne $n) { throw "Expected step $n" }
        $bitmap = [Drawing.Bitmap]::new((Resolve-Path "$out/$n.png").Path)
        try {
            $focused = @(for ($i = 0; $i -lt $step.buttons.Count; $i++) {
                if (Test-ButtonOutline $bitmap $step.rects[$i] $step.size $ring) { $step.buttons[$i] }
            })
            if ($focused.Count -ne 1 -or $focused[0] -ne $expected[$n]) {
                throw "Step $n expected an outline on $($expected[$n]), observed [$focused]"
            }
            Write-Host "$n $($step.key) -> $focused"
        } finally { $bitmap.Dispose() }
        $n++
    }
    if ($n -ne $expected.Count) { throw 'Incomplete focus sequence' }
} finally { Pop-Location }
