#!/bin/sh
# Builds sangria.wasm. Needs Blood 0.0.25, clang and wasm-ld.
set -eu
cd "$(dirname "$0")"
blood build sg.root -o sangria.wasm --emit cdylib --target wasm32-unknown-unknown --opt "${OPT:-z}"
