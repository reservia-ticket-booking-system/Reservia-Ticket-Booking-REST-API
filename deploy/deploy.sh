set -euo pipefail

fail() {
  echo "$1" >&2
  exit 1
}

exists() {
  [ -n "$(docker compose ps --all --quiet "$1" 2> /dev/null)" ]
}

start() {
  local service
  for service in nginx caddy; do
    if exists "$service"; then
      docker compose restart --no-deps "$service" || return 1
    fi
  done
  docker compose up -d "$@" --wait --wait-timeout 300
}

is_open() {
  local site
  site=$(sed -n 's/^SITE_URL=//p' .env | tail -n 1 | tr -d "\"'\r")
  for _ in $(seq 1 20); do
    if curl --fail --silent --max-time 10 --output /dev/null "$site/events"; then
      return 0
    fi
    sleep 3
  done
  return 1
}

keep_images() {
  local name
  for name in reservia-api reservia-website; do
    if docker image inspect "$name" > /dev/null 2>&1; then
      docker tag "$name" "$name:previous"
    fi
  done
}

go_back() {
  local name
  echo "The new version does not work, going back to $1"
  git checkout --quiet --detach "$1"
  for name in reservia-api reservia-website; do
    if docker image inspect "$name:previous" > /dev/null 2>&1; then
      docker tag "$name:previous" "$name"
    fi
  done
  if ! start --no-build || ! is_open; then
    fail "The old version does not start either"
  fi
  fail "The old version is running again"
}

main() {
  cd "$(dirname "$0")/.."
  [ -f .env ] || fail "There is no .env"
  exec 9> .git/deploy.lock
  flock --nonblock 9 || fail "Another update is running"
  [ -z "$(git status --porcelain --untracked-files=no)" ] || fail "Files on the server were changed by hand"

  git fetch --quiet origin main
  local old new
  old=$(git rev-parse HEAD)
  new=${1:-${SSH_ORIGINAL_COMMAND:-}}
  new=${new:-$(git rev-parse origin/main)}
  [[ $new =~ ^[0-9a-f]{40}$ ]] || fail "Give the full number of a commit"
  git merge-base --is-ancestor "$new" origin/main || fail "This commit is not in main"

  if exists postgres; then
    docker compose run --rm backup now
  fi
  keep_images
  git checkout --quiet --detach "$new"
  if ! docker compose build; then
    git checkout --quiet --detach "$old"
    fail "The build failed, the old version was not touched"
  fi
  if ! start || ! is_open; then
    [ "$old" != "$new" ] || fail "The website does not open, look at: docker compose ps -a"
    go_back "$old"
  fi
  docker image prune --force > /dev/null
  docker builder prune --force --filter until=168h > /dev/null
  echo "Running: $new"
}

main "$@"
exit
