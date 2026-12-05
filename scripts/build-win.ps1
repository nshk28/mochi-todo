# Builds dist\Mochi-Todo-Setup-<version>.exe
# NSIS (the installer compiler) breaks on very long folder paths, so the project
# is mapped to a temporary drive letter while building, then unmapped.
$ErrorActionPreference = 'Stop'
$proj = Split-Path -Parent $PSScriptRoot
$letter = @('M', 'Q', 'W', 'Y', 'X', 'V') | Where-Object { -not (Test-Path "$($_):\") } | Select-Object -First 1
if (-not $letter) { throw 'No free drive letter for the temporary mapping.' }

subst "$($letter):" "$proj"
try {
    Push-Location "$($letter):\"
    npx electron-builder --win nsis --x64 "-c.directories.output=$($letter):\dist"
    if ($LASTEXITCODE -ne 0) { throw "electron-builder failed ($LASTEXITCODE)" }
}
finally {
    Pop-Location
    subst "$($letter):" /d
}
Get-ChildItem (Join-Path $proj 'dist') -Filter '*.exe' | ForEach-Object { 'Built {0} ({1:N1} MB)' -f $_.FullName, ($_.Length / 1MB) }
