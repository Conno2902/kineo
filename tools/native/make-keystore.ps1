# Signaturschlüssel für Android-Releases anlegen – einmalig, außerhalb des Repos.
#
#   pwsh tools/native/make-keystore.ps1
#
# Legt ~/.kineo/kineo-release.jks an (4096-Bit RSA, 27 Jahre gültig), fragt Passwörter ab
# und gibt die vier GitHub-Secrets aus, die android.yml erwartet. Zusätzlich entsteht
# android/keystore.properties für lokale Release-Builds (ist in .gitignore).
#
# WICHTIG: Der Schlüssel ist die Identität der App im Play Store. Verlust = keine Updates
# mehr möglich. ~/.kineo sichern (Passwort-Manager, verschlüsseltes Backup).
[CmdletBinding()]
param([string]$Alias = "kineo")
$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "env.ps1")

$dir = Join-Path $env:USERPROFILE ".kineo"
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$jks = Join-Path $dir "kineo-release.jks"
if (Test-Path $jks) { throw "$jks existiert bereits. Nicht überschreiben – sonst verliert die App ihre Identität." }

$storePw = Read-Host -AsSecureString "Keystore-Passwort (mind. 12 Zeichen)"
$keyPw   = Read-Host -AsSecureString "Schlüssel-Passwort (Enter = gleich wie Keystore)"
$sp = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($storePw))
$kp = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($keyPw))
if (-not $kp) { $kp = $sp }
if ($sp.Length -lt 12) { throw "Passwort zu kurz." }

& "$env:JAVA_HOME\bin\keytool.exe" -genkeypair -v -keystore $jks -alias $Alias -keyalg RSA -keysize 4096 -validity 10000 `
  -storepass $sp -keypass $kp -dname "CN=Kineo, OU=App, O=Constantin Knopf, C=DE"
if ($LASTEXITCODE -ne 0) { throw "keytool fehlgeschlagen" }

# Lokale Gradle-Konfiguration (nicht versioniert)
$props = Join-Path $PSScriptRoot "..\..\android\keystore.properties"
@"
storeFile=$($jks -replace '\\','/')
storePassword=$sp
keyAlias=$Alias
keyPassword=$kp
"@ | Set-Content -Encoding ASCII $props

$b64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes($jks))
Write-Host "`nKeystore: $jks" -ForegroundColor Green
Write-Host "Lokal:    android/keystore.properties geschrieben (ignoriert von git)."
Write-Host "`nGitHub-Secrets setzen (gh secret set <NAME>):" -ForegroundColor Cyan
Write-Host "  ANDROID_KEYSTORE_B64       (Base64 des .jks, $($b64.Length) Zeichen)"
Write-Host "  ANDROID_KEYSTORE_PASSWORD"
Write-Host "  ANDROID_KEY_ALIAS          = $Alias"
Write-Host "  ANDROID_KEY_PASSWORD"
Write-Host "`nAutomatisch setzen? (gh muss angemeldet sein) [j/N]" -NoNewline
if ((Read-Host) -match '^[jJyY]') {
  $gh = Get-Command gh -ErrorAction SilentlyContinue
  if (-not $gh) { $gh = "$env:LOCALAPPDATA\Microsoft\WinGet\Packages\GitHub.cli_Microsoft.Winget.Source_8wekyb3d8bbwe\bin\gh.exe" }
  $b64 | & $gh secret set ANDROID_KEYSTORE_B64
  $sp  | & $gh secret set ANDROID_KEYSTORE_PASSWORD
  $Alias | & $gh secret set ANDROID_KEY_ALIAS
  $kp  | & $gh secret set ANDROID_KEY_PASSWORD
  Write-Host "Secrets gesetzt." -ForegroundColor Green
}
