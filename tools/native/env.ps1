# Lädt JAVA_HOME/ANDROID_HOME/PATH für die aktuelle Shell (ohne Neustart), z. B. in CI-ähnlichen Skripten:
#   . tools/native/env.ps1
$sdk = [Environment]::GetEnvironmentVariable("ANDROID_HOME", "User")
$jdk = [Environment]::GetEnvironmentVariable("JAVA_HOME", "User")
if ($sdk) { $env:ANDROID_HOME = $sdk; $env:ANDROID_SDK_ROOT = $sdk }
if ($jdk) { $env:JAVA_HOME = $jdk }
$env:PATH = "$jdk\bin;$sdk\platform-tools;$sdk\cmdline-tools\latest\bin;$sdk\emulator;$env:PATH"
