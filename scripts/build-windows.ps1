param([string]$Output = 'build')
$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
try {
    # The small helper that puts the picture inside the Screen Saver Settings window.
    $compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
    & $compiler /nologo /target:exe /platform:x64 /optimize+ /out:app\windows-preview.exe app\windows-preview.cs
    if ($LASTEXITCODE) { throw "Preview helper build failed ($LASTEXITCODE)" }
    $saver = Join-Path $Output 'win-unpacked\Driftwood Days.scr'
    if (Test-Path -LiteralPath $saver) { Remove-Item -LiteralPath $saver }
    & .\node_modules\.bin\electron-builder.cmd --win dir --x64 "--config.directories.output=$Output"
    if ($LASTEXITCODE) { throw "Windows packaging failed ($LASTEXITCODE)" }
    Rename-Item -LiteralPath (Join-Path $Output 'win-unpacked\Driftwood Days.exe') -NewName 'Driftwood Days.scr'
} finally {
    Pop-Location
}
