# Requires PowerShell 7 and the NSH Windows development host.
[CmdletBinding()]
param(
    [ValidateRange(1024, 3840)] [int]$Width = 1280,
    [ValidateRange(720, 2160)] [int]$Height = 800,
    [switch]$AllPages
)

$ErrorActionPreference = 'Stop'
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    $directory = "output/verification/windows-${Width}x${Height}"
    New-Item -ItemType Directory -Force -Path $directory | Out-Null
    $pages = if ($AllPages) { '["overview","orders","analytics","settings"]' } else { '[]' }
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
  await app.wait(350);
  await app.screenshot("$directory/$name-" + route + ".png");
}
"@
        $steps | nsh test App.tsx --target windows
        if ($LASTEXITCODE -ne 0) { throw "Capture failed for $name" }
    }
    Write-Output (Resolve-Path -LiteralPath $directory).Path
} finally {
    Pop-Location
}
