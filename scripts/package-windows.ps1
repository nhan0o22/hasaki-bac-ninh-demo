[CmdletBinding()]
param(
    [string]$Database = 'data/hasaki-bac-ninh.sqlite',
    [string]$OutputDirectory = 'artifacts',
    [string]$NodeArchive
)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$runtimeVersion = 'v22.24.0'
$runtimeName = "node-$runtimeVersion-win-x64"
$runtimeHash = '4263B6F719B291CEEC663D4416100E745429F3981E76EB97D362409E635E3366'
if ([System.Runtime.InteropServices.RuntimeInformation]::OSArchitecture -ne 'X64') {
    throw 'Build this offline package on Windows x64.'
}

function Assert-Exit([string]$Step) {
    if ($LASTEXITCODE -ne 0) { throw "$Step failed with exit code $LASTEXITCODE." }
}

Push-Location -LiteralPath $root
try {
    $databasePath = (Resolve-Path -LiteralPath $Database).Path
    $version = (Get-Content -LiteralPath 'package.json' -Raw | ConvertFrom-Json).version
    $name = "Hasaki-Bac-Ninh-$version-Windows-x64"
    $scratch = Join-Path $root ('.research/pack-' + [guid]::NewGuid().ToString('N'))
    $stage = Join-Path $scratch $name
    New-Item -ItemType Directory -Path $stage | Out-Null
    New-Item -ItemType Directory -Force -Path $OutputDirectory | Out-Null
    $output = (Resolve-Path -LiteralPath $OutputDirectory).Path
    $zip = Join-Path $output "$name.zip"
    if (Test-Path -LiteralPath $zip) { throw "Archive already exists: $zip" }

    if ($NodeArchive) {
        $source = (Resolve-Path -LiteralPath $NodeArchive).Path
    } else {
        $source = Join-Path $scratch "$runtimeName.zip"
        Invoke-WebRequest -Uri "https://nodejs.org/dist/$runtimeVersion/$runtimeName.zip" -OutFile $source
    }
    if ((Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash -ne $runtimeHash) {
        throw 'Node.js archive SHA-256 mismatch.'
    }
    Expand-Archive -LiteralPath $source -DestinationPath $scratch

    npm.cmd run build -- --logLevel warn
    Assert-Exit 'Build'
    $tracked = @(git -c core.quotePath=false ls-files)
    Assert-Exit 'Git source listing'
    foreach ($relative in $tracked) {
        $sourceFile = Join-Path $root $relative
        $destFile = Join-Path $stage $relative
        New-Item -ItemType Directory -Force -Path (Split-Path -Parent $destFile) | Out-Null
        Copy-Item -LiteralPath $sourceFile -Destination $destFile
    }
    Copy-Item -LiteralPath (Join-Path $root 'dist') -Destination (Join-Path $stage 'dist') -Recurse
    $runtime = Join-Path $stage 'runtime'
    New-Item -ItemType Directory -Path $runtime | Out-Null
    foreach ($file in @('node.exe', 'LICENSE')) {
        Copy-Item -LiteralPath (Join-Path (Join-Path $scratch $runtimeName) $file) -Destination $runtime
    }
    node 'scripts/database-copy.mjs' portable $databasePath (Join-Path $stage 'data/hasaki-bac-ninh.sqlite')
    Assert-Exit 'SQLite snapshot'
    Push-Location -LiteralPath $stage
    try {
        npm.cmd ci --omit=dev --no-audit --no-fund
        Assert-Exit 'Install production dependencies'
        & '.\runtime\node.exe' --import tsx 'server/initialize.ts'
        Assert-Exit 'Initialize the bundled database'
    } finally { Pop-Location }

    Push-Location -LiteralPath $scratch
    try {
        tar.exe -a -cf "$name.zip" $name
        Assert-Exit 'Create offline ZIP'
    } finally { Pop-Location }
    Move-Item -LiteralPath (Join-Path $scratch "$name.zip") -Destination $zip
    $checksum = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash.ToLowerInvariant()
    "$checksum  $name.zip" | Set-Content -LiteralPath (Join-Path $output "$name.sha256") -Encoding ascii
    Write-Output $zip
    Write-Output $checksum
} finally { Pop-Location }
