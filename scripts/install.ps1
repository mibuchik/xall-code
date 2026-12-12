$ErrorActionPreference = "Stop"

$Repo = "mibuchik/xall-code"
$Release = Invoke-RestMethod -Uri "https://api.github.com/repos/$Repo/releases/latest" -Headers @{ "User-Agent" = "xall-code-installer" }
$Tag = $Release.tag_name
$Ver = $Tag.TrimStart("v")
$Asset = "xall-code-$Ver-win-x64.zip"
$Base = "https://github.com/$Repo/releases/download/$Tag"
$InstallDir = Join-Path $env:LOCALAPPDATA "xall-code"

$TmpDir = Join-Path $env:TEMP "xall-code-install-$PID"
New-Item -ItemType Directory -Force -Path $TmpDir | Out-Null

try {
    Write-Host "[xall-code] Downloading $Asset ($Tag)..."
    $SumsPath = Join-Path $TmpDir "SHA256SUMS.txt"
    $ZipPath = Join-Path $TmpDir $Asset
    Invoke-WebRequest -Uri "$Base/SHA256SUMS.txt" -OutFile $SumsPath -UseBasicParsing
    Invoke-WebRequest -Uri "$Base/$Asset" -OutFile $ZipPath -UseBasicParsing

    $Expected = (Get-Content $SumsPath | Where-Object { $_ -match "\s+\*?$([regex]::Escape($Asset))$" } | Select-Object -First 1).Split(" ", [System.StringSplitOptions]::RemoveEmptyEntries)[0].ToLower()
    $Actual = (Get-FileHash -Path $ZipPath -Algorithm SHA256).Hash.ToLower()
    if (-not $Expected -or $Expected -ne $Actual) {
        throw "SHA-256 verification failed! expected=$Expected actual=$Actual"
    }

    New-Item -ItemType Directory -Force -Path $InstallDir | Out-Null
    Expand-Archive -LiteralPath $ZipPath -DestinationPath $InstallDir -Force

    $UserPath = [Environment]::GetEnvironmentVariable("Path", "User")
    if ($UserPath -notlike "*$InstallDir*") {
        $NewPath = if ($UserPath) { "$UserPath;$InstallDir" } else { $InstallDir }
        [Environment]::SetEnvironmentVariable("Path", $NewPath, "User")
        Write-Host "[xall-code] Added $InstallDir to your User PATH (restart terminal to use 'xall')."
    }
    Write-Host "[xall-code] Installed $Tag (SHA-256 verified) -> $(Join-Path $InstallDir 'xall.exe')"
} finally {
    Remove-Item -Recurse -Force -ErrorAction SilentlyContinue $TmpDir
}
