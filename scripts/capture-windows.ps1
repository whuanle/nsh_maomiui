# Requires PowerShell 7 and the NSH Windows development host.
[CmdletBinding()]
param(
    [ValidateRange(1024, 3840)] [int]$Width = 1280,
    [ValidateRange(720, 2160)] [int]$Height = 800,
    [switch]$AllPages,
    [switch]$ShowcaseMatrix
)

$ErrorActionPreference = 'Stop'

# A text selector still matches black-on-black native cells. Measure a cell in
# the actual screenshot, excluding the outer border and scaling to native DPI.
function Assert-ReadableTableCell {
    param([string]$Png, $Cell)
    Add-Type -AssemblyName System.Drawing
    $bitmap = [System.Drawing.Bitmap]::new($Png)
    try {
        $scaleX = $bitmap.Width / $Width
        $scaleY = $bitmap.Height / $Height
        $left = [int](($Cell.x + 3) * $scaleX)
        $top = [int](($Cell.y + 3) * $scaleY)
        $right = [int](($Cell.x + $Cell.width - 3) * $scaleX)
        $bottom = [int](($Cell.y + $Cell.height - 3) * $scaleY)
        $min = 255
        $max = 0
        for ($y = $top; $y -lt $bottom; $y++) {
            for ($x = $left; $x -lt $right; $x++) {
                $pixel = $bitmap.GetPixel($x, $y)
                $level = [int](0.2126 * $pixel.R + 0.7152 * $pixel.G + 0.0722 * $pixel.B)
                $min = [Math]::Min($min, $level)
                $max = [Math]::Max($max, $level)
            }
        }
        if (($max - $min) -lt 80) { throw "Order ID cell appears blank in $Png" }
    } finally {
        $bitmap.Dispose()
    }
}

Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    $directory = "output/verification/windows-${Width}x${Height}"
    New-Item -ItemType Directory -Force -Path $directory | Out-Null
    $pages = if ($AllPages) { '["overview","orders","analytics","performance","settings"]' } else { '[]' }
    $matrix = $ShowcaseMatrix.IsPresent.ToString().ToLowerInvariant()
    # NSH drives the actual window. Allow the native menu dismissal to finish
    # before sampling pixels. Each theme starts on a fresh app instance.
    foreach ($variant in @(
        @{ Name = 'light'; Appearance = ''; Density = ''; Expected = 32 },
        @{ Name = 'dark'; Appearance = '深色'; Density = '紧凑'; Expected = 28 },
        @{ Name = 'contrast'; Appearance = '高对比度'; Density = '宽松'; Expected = 36 }
    )) {
        $name = $variant.Name
        $steps = @"
await app.setViewport($Width, $Height)
await app.press("id:nav-showcase")
await app.waitFor("id:playground-primary")
for (const [id, label] of [["appearance", "$($variant.Appearance)"], ["density", "$($variant.Density)"]]) {
  if (!label) continue;
  await app.press("id:playground-" + id);
  await app.press(label);
  await app.wait(350);
}
const button = app.layout("id:playground-primary")
if (button?.height !== $($variant.Expected)) throw new Error("Unexpected $name button " + JSON.stringify(button))
await app.screenshot("$directory/$name-showcase.png")
await app.press("id:playground-dialog-entry")
await app.waitFor("role:dialog")
await app.wait(350)
await app.screenshot("$directory/$name-dialog.png")
await app.keyboard.press("escape")
await app.waitUntil(() => !app.shows("role:dialog"))
for (const route of $pages) {
  await app.press("id:nav-" + route);
  await app.waitFor("id:" + route + "-page");
  if (route === "orders") {
    await app.waitFor("text:ORD-2026-1042");
    console.log("ORDER_CELL", JSON.stringify(app.layout("text:ORD-2026-1042")));
  }
  await app.wait(350);
  await app.screenshot("$directory/$name-" + route + ".png");
  if (route === "overview") {
    const summary = () => app.accessibility("id:overview-revenue-chart")?.name;
    const previous = summary();
    await app.press("id:overview-refresh");
    await app.waitUntil(() => !!summary() && summary() !== previous);
    await app.wait(350);
    await app.screenshot("$directory/$name-overview-refresh.png");
  }
  if (route === "analytics") {
    for (const days of [7, 90]) {
      const period = "近 " + days + " 天";
      await app.press("id:analytics-period");
      await app.press("role:option[" + period + "]");
      await app.waitUntil(() => app.accessibility("id:analytics-revenue-chart")?.name?.includes(period));
      await app.wait(350);
      await app.screenshot("$directory/$name-analytics-" + days + ".png");
    }
  }
}
if ($matrix) {
  if ($pages.length) await app.press("id:nav-showcase");
  await app.waitFor("id:playground-input");
  await app.type("id:playground-input", "draft-42");
  for (const [locale, labels] of [
    ["zh", ["紧凑", "标准", "宽松"]],
    ["en", ["Compact", "Standard", "Comfortable"]]
  ]) {
    if (locale === "en") {
      await app.press("id:playground-locale");
      await app.press("English");
      await app.waitFor("Component Playground");
    }
    for (const [index, mode] of ["compact", "standard", "comfortable"].entries()) {
      const height = [28, 32, 36][index];
      if (app.layout("id:playground-primary")?.height !== height) {
        await app.press("id:playground-density");
        await app.press("role:option[" + labels[index] + "]");
      }
      await app.wait(350);
      if (app.layout("id:playground-primary")?.height !== height ||
          app.value("id:playground-input") !== "draft-42") {
        throw new Error("State mismatch in $name " + locale + " " + mode);
      }
      await app.screenshot("$directory/$name-" + locale + "-" + mode + ".png");
    }
  }
}
"@
        $log = $steps | nsh test App.tsx --target windows -v 2>&1
        $log | ForEach-Object { Write-Output "$_" }
        if ($LASTEXITCODE -ne 0) { throw "Capture failed for $name" }
        if ($AllPages) {
            $match = [regex]::Match(($log -join "`n"), 'ORDER_CELL (\{[^\r\n]+\})')
            if (!$match.Success) { throw 'Missing order cell bounds' }
            $cell = $match.Groups[1].Value | ConvertFrom-Json
            Assert-ReadableTableCell (Resolve-Path "$directory/$name-orders.png").Path $cell
        }
    }
    Write-Output (Resolve-Path -LiteralPath $directory).Path
} finally {
    Pop-Location
}
