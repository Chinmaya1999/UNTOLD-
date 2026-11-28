#!/usr/bin/env bash
# Uploads the locally generated product media to the server.
set -euo pipefail
: "${SSH_TARGET:?set SSH_TARGET=user@host}" "${SSH_KEY:?set SSH_KEY=/path/to/key}"
SRC="$(cd "$(dirname "$0")/.." && pwd)/client/public/media"
[ -f "$SRC/wordmark.png" ] || { echo "No media found. Run 'npm run media' first."; exit 1; }
SSH="ssh -i \"$SSH_KEY\" -o BatchMode=yes"
eval "$SSH" '"$SSH_TARGET"' "'mkdir -p ~/untold/media'"
rsync -rtz --delete --exclude='._*' --exclude='.DS_Store' -e "$SSH" "$SRC/" "$SSH_TARGET:untold/media/"
# The app runs as a different user and only needs to read. (macOS rsync lacks --chmod.)
eval "$SSH" '"$SSH_TARGET"' "'chmod -R u=rwX,go=rX ~/untold/media'"
echo "Media uploaded."
