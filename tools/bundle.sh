#!/bin/sh
# NM points at a node_modules folder with esbuild installed
cd "$(dirname "$0")/.." && python3 tools/page.py && "${NM:-node_modules}/.bin/esbuild" js/main.js --bundle --minify --format=esm --alias:three=./vendor/three.module.js --outfile=app.js --log-level=warning && ls -la app.js | awk '{print $5}'
