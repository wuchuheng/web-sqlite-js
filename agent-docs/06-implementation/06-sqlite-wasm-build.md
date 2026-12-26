# Building SQLite 3.55.0 WebAssembly from source

This project uses `sqlite3.wasm` from the [official SQLite 3.55.0 WebAssembly release](https://www.sqlite.org/2026/sqlite-wasm-3550000.zip). When you run `npm run build`, the [prebuild script](../../scripts/bundle-sqlite-assets.ts) verifies the [vendored binary](../../src/jswasm/sqlite3.wasm), optimizes it with Binaryen, and compresses it for embedding in the JavaScript bundle. You can run the normal project build without installing Emscripten.

Use this guide to reproduce the official binary and its JavaScript files when checking their origin or evaluating an upgrade. All build outputs go into a temporary directory. The commands leave the project files untouched.

## 1. Download and verify both SQLite archives

These steps were tested on Ubuntu 24.04 x86_64 with Bash and Node.js 22.20.0. You will need Git, a C/C++ compiler, GNU Make, Python 3, curl, OpenSSL, unzip, tar, xz, dpkg-deb, and about 3 GB of temporary disk space.

Start a fresh Bash session at the repository root. Run all five sections in order in that session to keep the toolchain paths and environment variables local to the build.

The [SQLite downloads page](https://www.sqlite.org/download.html) lists two archives used here. `sqlite-src-3550000.zip` contains the full source tree, including the `ext/wasm` build scripts that the `sqlite3.c` amalgamation omits. `sqlite-wasm-3550000.zip` contains the official binaries for comparison.

```bash
set -euo pipefail
repo=$(git rev-parse --show-toplevel)
work=$(mktemp -d)
echo "$work"
cd "$work"

curl -fsSL --retry 3 -O https://www.sqlite.org/2026/sqlite-src-3550000.zip
curl -fsSL --retry 3 -O https://www.sqlite.org/2026/sqlite-wasm-3550000.zip

openssl dgst -sha3-256 sqlite-src-3550000.zip |
  grep -F 1f452f4ec87773effe57e6cb21a437383b90837d4ad68873de3cecca3c193f0f
openssl dgst -sha3-256 sqlite-wasm-3550000.zip |
  grep -F 68eef3b3770c4ef772997ebd304d1a2eb0e9a6076118f290675c233877013b6a

unzip -q sqlite-src-3550000.zip
unzip -q sqlite-wasm-3550000.zip
src="$work/sqlite-src-3550000"
official="$work/sqlite-wasm-3550000/jswasm"
test "$(cat "$src/VERSION")" = 3.55.0
```

SQLite publishes **SHA3-256** checksums for the two ZIP archives. The steps below use **SHA-256** for the toolchain packages and the individual WASM file. If a checksum fails, verify the release version, download URL, and file integrity before continuing.

## 2. Set up a standalone toolchain

The [Emscripten 5.0.1 release](https://github.com/emscripten-core/emsdk/blob/main/emscripten-releases-tags.json) provides `emcc` and LLVM. Ubuntu’s WABT 1.0.34 package provides `wasm-strip`. The following commands unpack both packages into the temporary directory without installing them system-wide.

```bash
cd "$work"
release=bf32ae8b61ac8efeb7eca01b54c8307f992724f7
wabt=wabt_1.0.34+dsfg2+~cs1.0.32-1ubuntu2_amd64.deb
curl -fsSL --retry 3 -O "https://storage.googleapis.com/webassembly/emscripten-releases-builds/linux/$release/wasm-binaries.tar.xz"
curl -fsSL --retry 3 -O "https://archive.ubuntu.com/ubuntu/pool/universe/w/wabt/$wabt"

echo "bda6917b630fcc604cca39af433180adfd7195e378075331ceac926553684249  wasm-binaries.tar.xz" | sha256sum -c -
echo "ac76092c4ce135ea946f3f9b60b13cd0e1cbbbb8ae96c2bf4838b45950e833aa  $wabt" | sha256sum -c -
tar -xf wasm-binaries.tar.xz
dpkg-deb -x "$wabt" "$work/wabt"

export EM_CONFIG="$work/.emscripten"
cat > "$EM_CONFIG" <<EOF
LLVM_ROOT = '$work/install/bin'
BINARYEN_ROOT = '$work/install'
NODE_JS = '$(command -v node)'
EOF
export PATH="$work/install/emscripten:$work/install/bin:$work/wabt/usr/bin:$PATH"
export EMCC_CORES=4 BINARYEN_CORES=4
emcc --version
wasm-strip --version
```

## 3. Generate `sqlite3.c` and build the WASM and ES modules

Start at the root of the SQLite source tree. The configure step builds Jimsh, which SQLite uses to generate the amalgamated `sqlite3.c` file. Then use the template in `ext/wasm` to tell Make where to find the standalone toolchain.

```bash
cd "$src"
./configure --disable-tcl
make -j4 sqlite3.c

cd "$src/ext/wasm"
sed -e 's|@BIN_BASH@|/bin/bash|' \
    -e 's|@EMCC_WRAPPER@|emcc|' \
    -e 's|@BIN_WASM_STRIP@|wasm-strip|' \
    -e 's|@BIN_WASM_OPT@||' config.make.in > config.make

make clean
make b-esm t-stripccomments jswasm/sqlite3-opfs-async-proxy.js emcc_opt=-Oz
```

The `b-esm` target uses `emcc` to compile `api/sqlite3-wasm.c`, which includes the SQLite core generated in the previous step. The build also generates the JavaScript ES module and runs `wasm-strip` to remove debug information. The `-Oz` flag prioritizes code size.

Leave the optional `bin.wasm-opt` setting empty. The SDK’s version of `wasm-opt` does not support the `--disable-compact-imports` flag passed by SQLite 3.55.0. The project’s npm build runs its own optimization step separately.

## 4. Prepare the release files

Follow SQLite’s `ext/wasm/mkdist.sh` script to strip JavaScript comments while preserving license and version information. The WASM binary comes from `jswasm/esm/`, and both JavaScript files come from `jswasm/`.

```bash
cd "$src/ext/wasm"
out="$work/output"
mkdir -p "$out"
cp jswasm/esm/sqlite3.wasm "$out/"
../../tool/stripccomments -k -k < jswasm/sqlite3.mjs > "$out/sqlite3.mjs"
../../tool/stripccomments -k < jswasm/sqlite3-opfs-async-proxy.js > "$out/sqlite3-opfs-async-proxy.js"
wc -c "$out"/*
```

## 5. Compare the local build with the official release and the vendored binary

```bash
cd "$out"
echo "956e1b6f6522f2f52e36855ebf3d2ce81a44dad8ce5df88a6a8873f3892201b1  sqlite3.wasm" | sha256sum -c -
cmp sqlite3.wasm "$official/sqlite3.wasm"
cmp sqlite3.wasm "$repo/src/jswasm/sqlite3.wasm"
cmp sqlite3-opfs-async-proxy.js "$official/sqlite3-opfs-async-proxy.js"
sed 's/Emscripten SDK: 5\.0\.1-git$/Emscripten SDK: 5.0.1/' sqlite3.mjs |
  cmp - "$official/sqlite3.mjs"
echo "Verified SQLite 3.55.0 in $out"
```

`cmp` produces no output when the files match. The final comparison normalizes the SDK version comment in the pipeline without modifying either file.

| Local file                    |  Bytes | Expected result                                                         |
| ----------------------------- | -----: | ----------------------------------------------------------------------- |
| `sqlite3.wasm`                | 909791 | Matches both the official release and the vendored binary byte for byte |
| `sqlite3.mjs`                 | 445633 | Only the SDK version in the header differs. The local build adds `-git` |
| `sqlite3-opfs-async-proxy.js` |  24521 | Matches the official release byte for byte                              |

Save any artifacts you want to keep, exit the Bash session, and remove the temporary directory printed in step 1.

**Do not overwrite the project’s two JavaScript files.** They contain project-specific changes for inline loading, the OPFS proxy, and error handling. When upgrading SQLite, follow the [project build pipeline](01-build-and-run.md#13-build-pipeline) and verify the download year, release number, checksums, and toolchain for the new version. See the [SQLite build instructions](https://www.sqlite.org/wasm/doc/tip/building.md) for version-specific build targets.
