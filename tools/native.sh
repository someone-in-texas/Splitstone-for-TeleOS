#!/bin/bash
# Compile directly from the local Console checkout. Keep all build output
# under this cartridge and load only disposable, nonpersistent game stores.
set -euo pipefail
cd "$(dirname "$0")/.."
root="$(cd "${TELEOS_ROOT:-../..}" && pwd)"
build="$PWD/.work/native"
kit="$root/Sources/CartridgeKit"
os="$root/Sources/TeleOS"
test -f "$root/Resources/Bridge.js"
test -f "$kit/Cartridge.swift"
mkdir -p "$build/cache" "$build/tmp"
export TMPDIR="$build/tmp/"
args=(-swift-version 5 -module-cache-path "$build/cache" -target "$(uname -m)-apple-macosx14.0")
shopt -s nullglob
runtime=("$os/Runtime/CartridgeScheme.swift" "$os/Runtime/GameSession.swift" "$os/Runtime/LogReader.swift")
if [[ -f "$os/Runtime/WebTextFocus.swift" ]]; then runtime+=("$os/Runtime/WebTextFocus.swift"); fi
if [[ -f "$os/Runtime/SaveProfile.swift" ]]; then
  runtime+=("$os/Runtime/SaveProfile.swift")
  args+=(-DTELEOS_SAVES)
fi
swiftc "${args[@]}" -DDEBUG -parse-as-library -emit-library -static -emit-module -module-name CartridgeKit \
  "$kit"/*.swift "$kit"/Updates/*.swift -emit-module-path "$build/CartridgeKit.swiftmodule" -o "$build/libCartridgeKit.a"
swiftc "${args[@]}" -parse-as-library -DDEBUG -I "$build" -L "$build" -lCartridgeKit \
  "$os/Resources.swift" "${runtime[@]}" tools/native.swift -o "$build/Verify"
node tools/native-fixture.mjs "$build"
"$build/Verify" --offscreen "${1:-cartridge.xml}" "$build"
node tools/native-fixture.mjs "$build" --verify
