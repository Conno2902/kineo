# Android-Werkzeugkette für Kineo auf Windows einrichten – kostenfrei, ohne Android Studio.
#
#   pwsh tools/native/setup-android.ps1            # JDK 21 + SDK (Plattform/Build-Tools/Platform-Tools)
#   pwsh tools/native/setup-android.ps1 -Emulator  # zusätzlich Emulator + System-Image (≈ 1,5 GB)
#
# Legt JAVA_HOME und ANDROID_HOME für den Benutzer fest. Danach die Shell neu starten
# (oder `. tools/native/env.ps1` laden), dann `npm run android:debug`.
#
# Versionen folgen android/variables.gradle (Capacitor 9: compileSdk 37).
[CmdletBinding()]
param(
  [switch]$Emulator,
  [string]$SdkRoot = "$env:LOCALAPPDATA\Android\Sdk"
)
$ErrorActionPreference = "Stop"

function Step($m) { Write-Host "`n== $m" -ForegroundColor Cyan }

# --- compileSdk aus variables.gradle lesen -----------------------------------------
$vars = Get-Content (Join-Path $PSScriptRoot "..\..\android\variables.gradle") -Raw
$compileSdk = [regex]::Match($vars, "compileSdkVersion\s*=\s*(\d+)").Groups[1].Value
if (-not $compileSdk) { throw "compileSdkVersion nicht in android/variables.gradle gefunden." }
$buildTools = "$compileSdk.0.0"
# Ab SDK 37 heißen die Plattformpakete "android-37.0" (Minor-Releases), davor "android-35".
$platformPkg = if ([int]$compileSdk -ge 37) { "platforms;android-$compileSdk.0" } else { "platforms;android-$compileSdk" }
$imagePkg = if ([int]$compileSdk -ge 37) { "system-images;android-$compileSdk.0;google_apis;x86_64" } else { "system-images;android-$compileSdk;google_apis;x86_64" }

# --- JDK 21 (Temurin) ---------------------------------------------------------------
Step "JDK 21 (Eclipse Temurin)"
$jdk = Get-ChildItem "C:\Program Files\Eclipse Adoptium" -Directory -Filter "jdk-21*" -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $jdk) {
  $userJdk = Get-ChildItem "$env:LOCALAPPDATA\Programs\Eclipse Adoptium" -Directory -Filter "jdk-21*" -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($userJdk) { $jdk = $userJdk }
}
if (-not $jdk) {
  winget install --id EclipseAdoptium.Temurin.21.JDK -e --accept-source-agreements --accept-package-agreements --silent
  $jdk = Get-ChildItem "C:\Program Files\Eclipse Adoptium" -Directory -Filter "jdk-21*" -ErrorAction SilentlyContinue | Select-Object -First 1
  if (-not $jdk) { $jdk = Get-ChildItem "$env:LOCALAPPDATA\Programs\Eclipse Adoptium" -Directory -Filter "jdk-21*" -ErrorAction SilentlyContinue | Select-Object -First 1 }
}
if (-not $jdk) { throw "JDK 21 nicht gefunden. winget-Installation prüfen." }
$env:JAVA_HOME = $jdk.FullName
[Environment]::SetEnvironmentVariable("JAVA_HOME", $env:JAVA_HOME, "User")
Write-Host "JAVA_HOME = $env:JAVA_HOME"

# --- Android SDK command-line tools -------------------------------------------------
Step "Android SDK nach $SdkRoot"
New-Item -ItemType Directory -Force -Path $SdkRoot | Out-Null
$cmdline = Join-Path $SdkRoot "cmdline-tools\latest\bin\sdkmanager.bat"
if (-not (Test-Path $cmdline)) {
  # Aktuelle Version der command-line tools (Google ändert die Build-Nummer; Seite: developer.android.com/studio#command-line-tools-only)
  $zipUrl = "https://dl.google.com/android/repository/commandlinetools-win-13114758_latest.zip"
  $zip = Join-Path $env:TEMP "cmdline-tools.zip"
  Invoke-WebRequest -Uri $zipUrl -OutFile $zip
  $tmp = Join-Path $env:TEMP "cmdline-tools-extract"
  if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }
  Expand-Archive -Path $zip -DestinationPath $tmp
  $dest = Join-Path $SdkRoot "cmdline-tools\latest"
  New-Item -ItemType Directory -Force -Path (Split-Path $dest) | Out-Null
  if (Test-Path $dest) { Remove-Item $dest -Recurse -Force }
  Move-Item (Join-Path $tmp "cmdline-tools") $dest
}
$env:ANDROID_HOME = $SdkRoot
[Environment]::SetEnvironmentVariable("ANDROID_HOME", $SdkRoot, "User")
[Environment]::SetEnvironmentVariable("ANDROID_SDK_ROOT", $SdkRoot, "User")

# --- Pakete --------------------------------------------------------------------------
Step "SDK-Pakete: platform-tools, $platformPkg, build-tools;$buildTools"
$pkgs = @("platform-tools", $platformPkg, "build-tools;$buildTools")
if ($Emulator) { $pkgs += @("emulator", $imagePkg) }
# Lizenzen annehmen (ja-Antworten einspeisen)
$yes = ("y`n" * 20)
$yes | & $cmdline --sdk_root=$SdkRoot --licenses | Out-Null
& $cmdline --sdk_root=$SdkRoot --install @pkgs

# --- PATH für den Benutzer -------------------------------------------------------------
Step "PATH"
$userPath = [Environment]::GetEnvironmentVariable("PATH", "User")
$add = @("$SdkRoot\platform-tools", "$SdkRoot\cmdline-tools\latest\bin", "$SdkRoot\emulator", "$env:JAVA_HOME\bin")
foreach ($p in $add) { if ($userPath -notlike "*$p*") { $userPath = "$userPath;$p" } }
[Environment]::SetEnvironmentVariable("PATH", $userPath, "User")

# --- local.properties für Gradle ---------------------------------------------------------
$lp = Join-Path $PSScriptRoot "..\..\android\local.properties"
"sdk.dir=$($SdkRoot -replace '\\','\\')" | Set-Content -Encoding ASCII $lp

Step "Fertig"
& "$env:JAVA_HOME\bin\java.exe" -version
& $cmdline --sdk_root=$SdkRoot --list_installed
Write-Host "`nNächster Schritt: Shell neu öffnen, dann `npm run android:debug`." -ForegroundColor Green
