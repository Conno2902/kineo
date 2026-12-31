#!/usr/bin/env bash
# iOS-Projekt auf macOS vervollständigen (GitHub-Runner oder Mac).
#
# Capacitor 9 bindet Plugins über Swift Package Manager ein; `cap sync ios` legt dafür
# Symlinks in ios/App/CapApp-SPM/symlinks an. Das geht unter Windows nicht (EPERM),
# deshalb läuft dieser Schritt nur hier.
#
#   bash tools/native/ios-complete.sh            # dist/ muss vorhanden sein (npm run build:web)
#
set -euo pipefail
cd "$(dirname "$0")/../.."

test -f dist/index.html || { echo "dist/ fehlt – zuerst npm run build:web"; exit 1; }

# Falls die Plattform noch nie angelegt wurde (z. B. nach Löschen von ios/), neu anlegen.
if [ ! -d ios/App/App.xcodeproj ]; then
  npx cap add ios
fi

npx cap sync ios

# Kurzer Selbsttest: Plugins im SPM-Paket?
grep -q "capacitor-local-notifications" ios/App/CapApp-SPM/Package.swift \
  || { echo "Package.swift enthält die Plugins nicht – cap sync ios fehlgeschlagen?"; exit 1; }

echo "iOS-Projekt vollständig: ios/App/App.xcodeproj (+ CapApp-SPM mit Plugins)."
