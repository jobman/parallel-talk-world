#!/bin/bash
set -eu
node tests/rooms.mjs
npm ci --prefix server --ignore-scripts --no-audit --no-fund
node server/test.mjs
