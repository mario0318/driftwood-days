param(
    [string]$Payload,
    [string]$Installer,
    [string]$MakeNsis,
    [string]$SignTool,
    [string]$SigningDlib,
    [string]$SigningMetadata
)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$version = (Get-Content -Raw -LiteralPath (Join-Path $root 'package.json') | ConvertFrom-Json).version
if (!$Payload) {$Payload = Join-Path $root 'build/win-unpacked'}
if (!$Installer) {$Installer = Join-Path $root "build/Driftwood-Days-$version-Setup.exe"}
if (!(Test-Path -LiteralPath $Payload)) {throw 'Run npm run package first.'}
$Payload = (Resolve-Path -LiteralPath $Payload).Path
$Installer = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Installer)
foreach ($required in 'Driftwood Days.scr','resources/app.asar','resources/windows-preview.exe') {
    if (!(Test-Path -LiteralPath (Join-Path $Payload $required) -PathType Leaf)) {throw "Missing packaged file: $required"}
}
if (!$MakeNsis) {
    $command = Get-Command makensis.exe -ErrorAction SilentlyContinue
    if ($command) {$MakeNsis = $command.Source}
    else {
        $cache = Join-Path $env:LOCALAPPDATA 'electron-builder/Cache'
        $MakeNsis = Get-ChildItem -LiteralPath $cache -Filter makensis.exe -Recurse -File |
            Where-Object {$_.Directory.Name -ne 'Bin'} | Select-Object -First 1 -ExpandProperty FullName
    }
}
if (!$MakeNsis) {throw 'Install NSIS or provide -MakeNsis.'}
$signingDirectives = @()
if ($SignTool -or $SigningDlib -or $SigningMetadata) {
    if (!$SignTool -or !$SigningDlib -or !$SigningMetadata) {throw 'Provide all three signing parameters.'}
    $SignTool = (Resolve-Path -LiteralPath $SignTool).Path
    $SigningDlib = (Resolve-Path -LiteralPath $SigningDlib).Path
    $SigningMetadata = (Resolve-Path -LiteralPath $SigningMetadata).Path
    foreach ($signingPath in $SignTool,$SigningDlib,$SigningMetadata) {
        if ($signingPath -match '[%!"''$]') {throw 'NSIS signing paths cannot contain command or NSIS expansion characters.'}
    }
    foreach ($relativePath in 'Driftwood Days.scr','resources/windows-preview.exe') {
        $signature = Get-AuthenticodeSignature -LiteralPath (Join-Path $Payload $relativePath)
        if ($signature.Status -ne 'Valid' -or !$signature.TimeStamperCertificate) {
            throw "Sign and timestamp the staged payload before packaging: $relativePath"
        }
    }
    $commandLine = '"{0}" sign /fd SHA256 /tr http://timestamp.acs.microsoft.com /td SHA256 /dlib "{1}" /dmdf "{2}" "%1"' -f $SignTool,$SigningDlib,$SigningMetadata
    $signingDirectives = @(
        "!uninstfinalize '$commandLine' = 0"
        "!finalize '$commandLine' = 0"
    )
}
$manifest = Join-Path (Split-Path -Parent $Payload) 'installer-files.nsh'
$folders = @(Get-ChildItem -LiteralPath $Payload -Directory -Recurse |
    Sort-Object FullName | ForEach-Object {$_.FullName.Substring($Payload.Length+1)})
$files = Get-ChildItem -LiteralPath $Payload -File -Recurse | Sort-Object FullName
$lines = $signingDirectives + @(
    '!macro InstallPayload'
    'SetOutPath "$INSTDIR"'
    ('File /r "{0}\*"' -f $Payload)
    '!macroend'
    '!macro RemovePayload'
    foreach ($file in $files) {
        'Push "$INSTDIR\{0}"' -f $file.FullName.Substring($Payload.Length+1)
        'Call un.RemovePayloadFile'
    }
    foreach ($folder in ($folders | Sort-Object Length -Descending)) {'RMDir "$INSTDIR\{0}"' -f $folder}
    '!macroend'
)
Set-Content -LiteralPath $manifest -Value $lines -Encoding utf8BOM
& $MakeNsis "/DVERSION=$version" "/DINSTALLER=$Installer" "/DMANIFEST=$manifest" (Join-Path $root 'installer/installer.nsi')
if ($LASTEXITCODE) {throw "Installer compilation failed ($LASTEXITCODE)"}
if ($signingDirectives.Count) {
    $signature = Get-AuthenticodeSignature -LiteralPath $Installer
    if ($signature.Status -ne 'Valid' -or !$signature.TimeStamperCertificate) {
        throw "Installer signature or timestamp verification failed: $($signature.Status)"
    }
}
