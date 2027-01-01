#Requires -Version 7.0
[CmdletBinding()]
param(
    [ValidateSet('headless','windows','web','macos','linux')]
    [string[]]$Targets = @('headless'),
    [switch]$Rust
)
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$output = Join-Path $repo 'output/ai'
New-Item -Path $output -ItemType Directory -Force | Out-Null
$stage = [IO.Directory]::CreateTempSubdirectory('maomi-ai-').FullName
function Invoke-AiCheck([string]$Label, [string]$Executable, [string[]]$Arguments) {
    & $Executable @Arguments 2>&1 | Tee-Object -FilePath (Join-Path $output "$Label.log")
    if ($LASTEXITCODE -ne 0) { throw "$Label failed with code $LASTEXITCODE" }
}
Push-Location $repo
try {
    Invoke-AiCheck 'engine' 'node' @('--test','tests/ai/runtime.test.mjs')
    Invoke-AiCheck 'layers' 'node' @('scripts/check-layers.mjs')
    Invoke-AiCheck 'check' 'nsh' @('check')
    Invoke-AiCheck 'build' 'nsh' @('build','--release')
    Invoke-AiCheck 'stage' 'node' @('scripts/copy-framework.mjs',"$stage/src/framework")
    . "$repo/scripts/extension-package.ps1"
    $core = Get-Content -Raw "$repo/src/framework/nsh.json" | ConvertFrom-Json
    $catalog = Import-PowerShellDataFile "$repo/scripts/extensions.psd1"
    foreach ($kind in 'chat','plot') {
        $path = "src/extensions/$kind"
        $files = @(Get-MaomiExtensionFiles "$repo/$path" $kind $catalog[$kind] $core.version)
        Copy-MaomiExtension "$repo/$path" "$stage/$path" $files
    }
    $example = New-Item -ItemType Directory "$stage/examples/ai-assistant" -Force
    Get-ChildItem -LiteralPath "$repo/examples/ai-assistant" -File |
        Where-Object Extension -In '.ts','.tsx','.css','.json','.mjs','.lock','.swift' | Copy-Item -Destination $example
    Copy-Item -LiteralPath 'examples/ai-assistant/.tests' -Destination "$stage/examples/ai-assistant" -Recurse
    Copy-Item -LiteralPath 'theme.json' -Destination $stage
    New-Item -Path "$stage/docs","$stage/tests/ai" -ItemType Directory -Force | Out-Null
    Copy-Item -LiteralPath 'docs/ai-runtime.md' -Destination "$stage/docs"
    Copy-Item -LiteralPath 'tests/ai/runtime.test.mjs' -Destination "$stage/tests/ai"
    Copy-Item -LiteralPath 'examples/ai-assistant/README.md' -Destination "$stage/README.md"
    if ($Rust) {
        Set-Location "$repo/examples/rust-interop"
        Invoke-AiCheck 'rust-check' 'nsh' @('check')
        Invoke-AiCheck 'rust' 'nsh' @('test','.tests/AiTool.test.tsx')
    }
    # Archive the clean staging tree before NSH generates any caches. The framework
    # manifest also contains plain JS alongside declarations, so retain all its entries.
    [IO.Compression.ZipFile]::CreateFromDirectory($stage,"$stage.zip")
    [IO.Compression.ZipFile]::ExtractToDirectory("$stage.zip","$stage/unpacked")
    Set-Location "$stage/unpacked"
    Invoke-AiCheck 'archive-engine' 'node' @('--test','tests/ai/runtime.test.mjs')
    Set-Location "$stage/unpacked/examples/ai-assistant"
    Invoke-AiCheck 'consumer-check' 'nsh' @('check')
    Invoke-AiCheck 'consumer-build' 'nsh' @('build','--release')
    foreach ($target in $Targets) {
        $arguments = @('test','.tests/App.test.tsx','--junit',"$output/consumer-$target.xml")
        if ($target -ne 'headless') { $arguments += @('--target',$target) }
        Invoke-AiCheck "consumer-$target" 'nsh' $arguments
    }
    Copy-Item -LiteralPath "$stage.zip" -Destination "$output/maomi-ui-chat-preview.zip" -Force
    Write-Output "$output/maomi-ui-chat-preview.zip"
} finally {
    Pop-Location
    $temporary = [IO.Path]::GetFullPath([IO.Path]::GetTempPath()).TrimEnd('\','/')
    if ((Split-Path -Parent $stage) -eq $temporary -and (Split-Path -Leaf $stage) -like 'maomi-ai-*') {
        Remove-Item -LiteralPath $stage -Recurse -Force
        if (Test-Path -LiteralPath "$stage.zip") { Remove-Item -LiteralPath "$stage.zip" -Force }
    }
}
