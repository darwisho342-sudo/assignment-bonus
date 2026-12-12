#!/usr/bin/env bash
set -euo pipefail

base=http://127.0.0.1:8080
response=$(mktemp)
export VERIFY_DIR
VERIFY_DIR=$(mktemp -d)

run() {
  printf '\n$'
  printf ' %q' "$@"
  printf '\n'
  "$@"
}

request() {
  local expected=$1
  shift
  run curl -sSi "$@" | tee "$response" | awk '/^\$ curl/ || /^HTTP\// || tolower($0) ~ /^content-type:/ || /^(\{|\[)/'
  echo
  actual=$(awk '/^HTTP\// {print $2; exit}' "$response")
  [[ "$actual" == "$expected" ]]
  if (( expected >= 400 )); then
    body | jq -e --argjson code "$expected" '
      keys == ["error"] and (.error |
        keys == ["details", "message", "status"] and
        .status == $code and (.message | type == "string") and
        (.details | type == "array"))
    ' > /dev/null
  fi
}

body() {
  sed -n '/^HTTP\//,$p' "$response" | tr -d '\r' | sed '1,/^$/d'
}

json=(-H 'Content-Type: application/json')
missing=000000000000000000000000

run docker compose ps
run docker compose exec -T api node seed.js
run docker compose exec -T api node seed.js
course=$(curl -fsS "$base/api/courses" | jq -er '.[] | select(.code=="WEB101") | .id')
export VERIFY_COURSE_URL="$base/courses/$course"

request 400 "$base/api/courses" "${json[@]}" --data-binary '{"name":'
request 400 "$base/api/tasks/bad-id"
request 404 "$base/api/tasks/$missing"
request 404 "$base/api/tasks" "${json[@]}" -d "{\"title\":\"Missing course\",\"course\":\"$missing\"}"
request 400 "$base/api/courses" "${json[@]}" -d '{"name":"x","code":"X"}'
request 409 "$base/api/courses" "${json[@]}" -d '{"name":"Duplicate course","code":" web101 "}'
request 409 -X DELETE "$base/api/courses/$course"
request 404 "$base/api/unknown"

printf '\n$ docker compose exec -T api node --input-type=module < verification/internal-error.js\n'
docker compose exec -T api node --input-type=module < verification/internal-error.js

request 200 "$base/api/tasks?status=doing"
body | jq -e '.total == 2 and all(.items[]; .status == "doing")' > /dev/null
request 200 "$base/api/tasks?course=$course"
body | jq -e --arg course "$course" '.total == 3 and all(.items[]; .course.id == $course)' > /dev/null
request 200 "$base/api/tasks?page=2&limit=2"
body | jq -e '.total == 5 and .page == 2 and (.items | length) == 2' > /dev/null

request 201 "$base/api/tasks" "${json[@]}" -d "{\"title\":\"Persist across Compose restart\",\"course\":\"$course\"}"
task=$(body | jq -er '.id')
run docker compose down
run docker compose up -d --wait
request 200 "$base/api/tasks/$task"

npm install --prefix "$VERIFY_DIR" --no-audit --no-fund --silent playwright
run node verification/browser.mjs

run docker compose stop api
request 502 "$base/api/tasks"
run docker compose start api
curl -fsS --retry 10 --retry-all-errors --retry-delay 1 "$base/api/tasks/$task" > /dev/null
request 200 "$base/api/tasks/$task"

if run docker compose exec -T mongo mongosh --quiet --host mongo \
    --eval 'db.getSiblingDB("study_tracker").tasks.countDocuments({})'; then
  echo 'Unauthenticated database command unexpectedly succeeded' >&2
  exit 1
fi
run docker compose exec -T mongo sh -c 'mongosh --quiet --host mongo --username "$MONGO_INITDB_ROOT_USERNAME" --password "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --eval "db.getSiblingDB(\"study_tracker\").tasks.countDocuments({})"'
