set -euo pipefail
umask 077

folder=/backups
name_pattern='20[0-9][0-9]-[0-9][0-9]-[0-9][0-9]_[0-9][0-9]-[0-9][0-9]-[0-9][0-9]'

say() {
  echo "$(date '+%F %T') $*"
}

names() {
  find "$folder" -mindepth 1 -maxdepth 1 -type d -name "$name_pattern" -printf '%f\n' | sort -r
}

newest() {
  names | sed -n 1p
}

last_planned() {
  local today
  today="$(date +%F)_${BACKUP_TIME/:/-}-00"
  if [[ "$(date +%F_%H-%M-%S)" < "$today" ]]; then
    echo "$(date -d yesterday +%F)_${BACKUP_TIME/:/-}-00"
  else
    echo "$today"
  fi
}

up_to_date() {
  [[ ! "$(newest)" < "$(last_planned)" ]]
}

remove_old() {
  local oldest name
  oldest="$(date -d "$BACKUP_KEEP days ago" +%F_%H-%M-%S)"
  names | tail -n "+$((BACKUP_KEEP + 1))" | while read -r name; do
    if [[ "$name" < "$oldest" ]]; then
      rm -rf "${folder:?}/$name"
      say "Old backup removed: $name"
    fi
  done
}

make_backup() {
  local name work
  name="$(date +%F_%H-%M-%S)"
  work="$(mktemp -d "$folder/.unfinished-XXXXXX")"
  trap "rm -rf '$work'" EXIT
  pg_dump --format=custom --file="$work/database.dump"
  pg_restore --list "$work/database.dump" > /dev/null
  tar -czf "$work/uploads.tgz" -C /uploads .
  gzip --test "$work/uploads.tgz"
  sync "$work"/*
  mv -T "$work" "$folder/$name"
  trap - EXIT
  say "Backup done: $name, $(du -sh "$folder/$name" | cut -f1)"
}

restore() {
  local name="${1:-}" others
  if [[ "$name" == newest ]]; then
    name="$(newest)"
  fi
  if [[ -z "$name" ]] || ! names | grep -qxF -- "$name"; then
    say "Choose one of these, or newest:"
    names
    exit 1
  fi
  others="$(psql -Atc "select count(*) from pg_stat_activity where datname = current_database() and pid <> pg_backend_pid()")"
  if ((others > 0)); then
    say "The database is in use. Run first: docker compose stop api"
    exit 1
  fi
  pg_restore --list "$folder/$name/database.dump" > /dev/null
  gzip --test "$folder/$name/uploads.tgz"
  if [[ "${2:-}" != without-copy ]]; then
    say "Saving what is there now, so this can be undone"
    if ! bash "$0" copy; then
      say "That did not work, nothing was changed. To go on anyway: restore $name without-copy"
      exit 1
    fi
  fi
  gosu 1000:1000 tar -xpzf - -C /uploads < "$folder/$name/uploads.tgz"
  if ! {
    echo "set client_min_messages = warning; begin; drop schema public cascade; create schema public;"
    pg_restore --file=- "$folder/$name/database.dump" && echo "commit;"
  } | psql --quiet --output=/dev/null --set=ON_ERROR_STOP=1; then
    say "The restore did not work, the database is as it was before"
    exit 1
  fi
  say "Restored: $name. Now run: docker compose up -d"
}

every_day() {
  local told=0
  say "A backup every day at $BACKUP_TIME, the newest $BACKUP_KEEP stay"
  find "$folder" -mindepth 1 -maxdepth 1 -type d -name '.unfinished-*' -mmin +60 -exec rm -rf {} +
  while true; do
    if up_to_date; then
      if ((SECONDS >= told)); then
        say "Backups are up to date, newest: $(newest)"
        told=$((SECONDS + 3600))
      fi
      sleep 30
    elif bash "$0" now; then
      told=0
    else
      say "Backup failed, next try in 10 minutes"
      told=0
      sleep 600
    fi
  done
}

if [[ ! "$BACKUP_TIME" =~ ^([01][0-9]|2[0-3]):[0-5][0-9]$ ]]; then
  say "BACKUP_TIME must look like 03:00"
  exit 1
fi
if [[ ! "$BACKUP_KEEP" =~ ^[1-9][0-9]{0,2}$ ]]; then
  say "BACKUP_KEEP must be a number from 1 to 999"
  exit 1
fi

case "${1:-}" in
  daily) every_day ;;
  now)
    make_backup
    remove_old
    ;;
  copy) make_backup ;;
  list) names ;;
  check) up_to_date ;;
  restore) restore "${2:-}" "${3:-}" ;;
  *)
    echo "Use: now, list, restore"
    exit 1
    ;;
esac
