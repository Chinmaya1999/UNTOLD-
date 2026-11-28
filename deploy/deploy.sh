#!/usr/bin/env bash
# Runs on the server. Usage: deploy.sh <image:tag>
# Needs ~/untold/app.env. Touches only containers, images and volumes named "untold*".
set -Eeuo pipefail

IMAGE=${1:?usage: deploy.sh image:tag}
APP=untold
DIR="$HOME/untold"
ENV_FILE="$DIR/app.env"
PORT=${APP_PORT:?APP_PORT is required}
CANDIDATE_PORT=${CANDIDATE_PORT:-18090}

log() { printf '[deploy] %s\n' "$*"; }
exists() { docker container inspect "$1" >/dev/null 2>&1; }

exec 9>"$DIR/deploy.lock"
flock -n 9 || { log "another deployment is running"; exit 1; }
[ -f "$ENV_FILE" ] || { log "missing $ENV_FILE"; exit 1; }
mkdir -p "$DIR/media"

# Refuse to take a port that something else is already using.
if ! exists "$APP" && ss -ltnH "sport = :$PORT" | grep -q .; then
  log "port $PORT is already in use by another service"; exit 1
fi

run() { # name, publish spec
  docker run -d --name "$1" -p "$2" \
    --env-file "$ENV_FILE" \
    -v "$DIR/media:/app/client/dist/media:ro" \
    -v "$APP-uploads:/app/server/uploads" \
    --init --memory 350m --memory-swap 700m \
    -e NODE_OPTIONS=--max-old-space-size=256 \
    --cap-drop ALL --security-opt no-new-privileges --read-only --tmpfs /tmp \
    --log-opt max-size=10m --log-opt max-file=3 \
    "$IMAGE" >/dev/null
}

# Healthy means the app answers and can read the catalogue from the database.
healthy() { # name
  for _ in $(seq 1 40); do
    [ "$(docker inspect -f '{{.State.Running}}' "$1")" = true ] || return 1
    docker exec "$1" node -e "fetch('http://127.0.0.1:4000/api/catalogue',{signal:AbortSignal.timeout(4000)}).then(r=>r.json()).then(d=>process.exit(d.products.length?0:1)).catch(()=>process.exit(1))" 2>/dev/null && return 0
    sleep 2
  done
  return 1
}

restore() {
  trap - ERR INT TERM
  docker rm -f "$APP-candidate" >/dev/null 2>&1 || true
  if exists "$APP-previous"; then
    log "restoring the previous release"
    docker rm -f "$APP" >/dev/null 2>&1 || true
    docker rename "$APP-previous" "$APP"
    docker start "$APP" >/dev/null
  elif exists "$APP"; then
    docker start "$APP" >/dev/null
  fi
}
trap 'restore; exit 1' ERR INT TERM

log "pulling $IMAGE"
docker pull -q "$IMAGE"

log "checking the new release before switching"
docker rm -f "$APP-candidate" >/dev/null 2>&1 || true
run "$APP-candidate" "127.0.0.1:$CANDIDATE_PORT:4000"
if ! healthy "$APP-candidate"; then
  docker logs --tail 40 "$APP-candidate" || true
  docker rm -f "$APP-candidate" >/dev/null
  log "new release failed its health check; the running release is unchanged"
  exit 1
fi
docker rm -f "$APP-candidate" >/dev/null

log "switching"
if exists "$APP"; then
  docker rm -f "$APP-previous" >/dev/null 2>&1 || true
  docker stop -t 15 "$APP" >/dev/null
  docker rename "$APP" "$APP-previous"
fi
run "$APP" "$PORT:4000"
docker update --restart unless-stopped "$APP" >/dev/null
if ! healthy "$APP"; then
  docker logs --tail 40 "$APP" || true
  log "new release failed after switching"
  exists "$APP-previous" || docker rm -f "$APP" >/dev/null
  restore
  exit 1
fi
trap - ERR INT TERM
docker rm -f "$APP-previous" >/dev/null 2>&1 || true

# Keep the three newest releases of this app only.
REPO=${IMAGE%:*}
docker images "$REPO" --format '{{.Repository}}:{{.Tag}}' | grep -v ':latest$' | tail -n +4 | xargs -r docker rmi >/dev/null 2>&1 || true

log "live: $IMAGE on port $PORT"
