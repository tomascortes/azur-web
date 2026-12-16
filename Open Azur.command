#!/bin/zsh
set -e
cd "$0:A:h"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if [[ ! -f dist/index.html ]]; then
  npm ci
  npm run build
fi
exec node scripts/serve.mjs --open
