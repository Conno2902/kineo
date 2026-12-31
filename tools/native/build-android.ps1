# Android-Build aus der Web-Ausgabe: Web bauen → in die Hülle kopieren → Gradle.
#
#   pwsh tools/native/build-android.ps1                  # Debug-APK
#   pwsh tools/native/build-android.ps1 -Release         # Release-APK + AAB (braucht Keystore, siehe make-keystore.ps1)
#   pwsh tools/native/build-android.ps1 -SkipWeb         # dist/ ist schon aktuell
#
# Ergebnis: android/app/build/outputs/apk/{debug,release}/*.apk bzw. bundle/release/*.aab
[CmdletBinding()]
param([switch]$Release, [switch]$SkipWeb)
$ErrorActionPreference = "Stop"
$root = Resolve-Path (Join-Path $PSScriptRoot "..\..")
Set-Location $root
. (Join-Path $PSScriptRoot "env.ps1")

if (-not $SkipWeb) {
  Write-Host "== Web-Ausgabe bauen" -ForegroundColor Cyan
  npm run build:web
  if ($LASTEXITCODE -ne 0) { throw "build:web fehlgeschlagen" }
}

Write-Host "== In die Hülle kopieren (cap sync android)" -ForegroundColor Cyan
npx cap sync android
if ($LASTEXITCODE -ne 0) { throw "cap sync fehlgeschlagen" }

Write-Host "== Gradle" -ForegroundColor Cyan
Push-Location android
try {
  if ($Release) { .\gradlew.bat assembleRelease bundleRelease --no-daemon }
  else { .\gradlew.bat assembleDebug --no-daemon }
  if ($LASTEXITCODE -ne 0) { throw "Gradle fehlgeschlagen" }
} finally { Pop-Location }

$out = if ($Release) { "android/app/build/outputs/apk/release" } else { "android/app/build/outputs/apk/debug" }
Get-ChildItem $out -Filter *.apk | ForEach-Object { "{0}  {1:N1} MB" -f $_.FullName, ($_.Length / 1MB) }
if ($Release) { Get-ChildItem android/app/build/outputs/bundle/release -Filter *.aab | ForEach-Object { "{0}  {1:N1} MB" -f $_.FullName, ($_.Length / 1MB) } }
