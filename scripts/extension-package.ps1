# Preserve preview.N -> legacy.N for existing users. Other channels need their
# own compatibility archive so they cannot overwrite the regular core ZIP.
function Get-MaomiLegacyVersion([string]$CoreVersion) {
    if ($CoreVersion -cmatch '^([^-]+)-preview\.([0-9]+)$') { return "$($Matches[1])-legacy.$($Matches[2])" }
    return $CoreVersion -replace '^([^-]+)-', '$1-legacy.channel.'
}

# Shared by local ZIP verification and crate staging. Copy only reviewed TS/TSX files.
function Get-MaomiExtensionFiles {
    param([string]$Source, [string]$Kind, [hashtable]$Spec, [string]$CoreVersion)
    $name = "maomi-ui-$Kind"
    $manifest = Get-Content -LiteralPath "$Source/nsh.json" -Raw | ConvertFrom-Json -AsHashtable
    if ($manifest.name -cne $name -or $manifest.exports[$name] -cnotmatch '^index\.tsx?$' -or
        $manifest.dependencies.Count -ne 1 -or $manifest.dependencies['maomi-ui'] -cne "=$CoreVersion") {
        throw "Invalid extension or core version for $name"
    }
    $files = @($manifest.exports.Values) + @($Spec.files | Where-Object { $_ })
    if ($Spec.legacy -ne $false -and $Kind -ne 'editor' -and $files.Count -ne 1) {
        throw "The historical single-file entry must remain self-contained: $name"
    }
    foreach ($key in $manifest.exports.Keys) {
        if ($key -cne $name -and $key -cnotmatch "^$name/([a-z][a-z0-9-]*/)*[a-z][a-z0-9-]*$") {
            throw "Foreign export in $name ($key)"
        }
    }
    $sources = @(Get-ChildItem -LiteralPath $Source -File -Recurse -Include '*.ts','*.tsx' |
        ForEach-Object { [IO.Path]::GetRelativePath($Source, $_.FullName).Replace('\','/') })
    $unique = @($files | Sort-Object -Unique)
    $difference = Compare-Object $unique $sources -CaseSensitive
    if ($difference) { throw "Source and archive file lists differ for $name ($($difference.InputObject -join ', '))" }
    foreach ($file in $unique) {
        if ($file -cnotmatch '^([a-zA-Z0-9_-]+/)*[a-zA-Z0-9_-]+\.tsx?$' -or
            !(Test-Path -LiteralPath "$Source/$file" -PathType Leaf)) {
            throw "Invalid file for $name ($file)"
        }
        $file
    }
}

function Copy-MaomiExtension {
    param([string]$Source, [string]$Destination, [string[]]$Files)
    foreach ($file in @('nsh.json') + $Files) {
        $target = Join-Path $Destination $file
        New-Item -ItemType Directory -Force -Path (Split-Path -Parent $target) | Out-Null
        Copy-Item -LiteralPath "$Source/$file" -Destination $target
    }
}
