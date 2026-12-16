#!/usr/bin/env bash
# Run with the backend PR checkout as the first argument. Requires Docker, Maven,
# Java 17, npm, Python Playwright and Chromium (override CHROMIUM_PATH if needed).
set -euo pipefail
be=$(cd "${1:?provide backend checkout}" && pwd)
ui=$(cd "$(dirname "$0")/.." && pwd)
tmp=$(mktemp -d)
db=$(docker run -d --rm -p 127.0.0.1:55432:5432 -e POSTGRES_USER=bread_test -e POSTGRES_PASSWORD=bread_test_password -e POSTGRES_DB=bread_mvp_browser postgres:16-alpine)
pid=
cleanup() {
  if [[ -n "$pid" ]]; then kill "$pid" 2>/dev/null || true; fi
  docker stop "$db" >/dev/null
  rm -rf "$tmp"
}
trap cleanup EXIT
for _ in {1..60}; do
  if docker exec "$db" pg_isready -U bread_test >/dev/null; then break; fi
  sleep 1
done
cd "$ui"
npm ci
VITE_API_BASE_URL=http://127.0.0.1:18188 npm run build
cd "$be"
mvn -B -ntp test-compile dependency:build-classpath "-Dmdep.outputFile=$tmp/classpath"
for role in planner driver manager; do
  : >"$tmp/server.log"
  java -cp "target/test-classes:target/classes:$(cat "$tmp/classpath")" com.erpstore.bread.BreadBrowserFixture "$role" "$ui/dist" >"$tmp/server.log" 2>&1 &
  pid=$!
  for _ in {1..180}; do
    if grep -q 'Started BreadBrowserFixture' "$tmp/server.log"; then break; fi
    if ! kill -0 "$pid"; then cat "$tmp/server.log"; exit 1; fi
    sleep 1
  done
  if ! grep -q 'Started BreadBrowserFixture' "$tmp/server.log"; then
    tail -40 "$tmp/server.log"; exit 1
  fi
  python "$ui/tests/bread_browser.py" "$role"
  kill "$pid"
  wait "$pid" || true
  pid=
done
