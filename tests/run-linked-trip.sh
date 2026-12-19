#!/usr/bin/env bash
# Arguments: backend checkout, existing baseline dist, fixed dist. Synthetic loopback-only fixture.
set -euo pipefail
be=$(realpath "$1"); old=$(realpath "$2"); fixed=$(realpath "$3")
tmp=$(mktemp -d)
db=$(docker run --rm -d -p 127.0.0.1:55432:5432 -e POSTGRES_USER=bread_test -e POSTGRES_PASSWORD=bread_test_password -e POSTGRES_DB=bread_mvp_browser postgres:16-alpine)
export BREAD_TEST_CONTAINER="$db"
pid=
stop(){ if [[ -n "$pid" ]]; then kill "$pid" || true; wait "$pid" || true; pid=; fi; }
cleanup(){ stop; docker stop "$db" >/dev/null; rm -rf "$tmp"; }
trap cleanup EXIT
(cd "$be" && mvn -B -ntp test-compile dependency:build-classpath "-Dmdep.outputFile=$tmp/cp")
cp="$be/target/test-classes:$be/target/classes:$(cat "$tmp/cp")"
start(){
  stop
  java -cp "$cp" com.erpstore.bread.BreadBrowserFixture "$1" "$2" >"$tmp/spring.log" 2>&1 &
  pid=$!
  for _ in {1..150}; do
    if grep -q 'Started BreadBrowserFixture' "$tmp/spring.log"; then return; fi
    kill -0 "$pid"; sleep 1
  done
  return 1
}
post(){ curl -fsS -H 'Content-Type: application/json' --data "$2" "http://127.0.0.1:18188/api/v1/deliveries$1"; }
start planner "$old"
id=$(post '' '{"attemptKey":"7f13f267-e132-420d-ab0e-34ef89fddb10","tripId":1,"customerId":1,"employeeRef":"driver","deliveryDate":"2026-03-02"}' | jq -er '.data.deliveryId')
start driver "$old"
post /confirm "{\"deliveryId\":$id,\"version\":0,\"idempotencyKey\":\"be93d267-f5fb-4216-8732-0951a41a6fca\",\"items\":[{\"productId\":1,\"deliveredQty\":1,\"exchangedQty\":0,\"returnedQty\":0}],\"payments\":[],\"discrepancyReason\":\"Fixture\"}" >/dev/null
start manager "$old"
post "/$id/approve" '{"reconciliationVersion":1}' >/dev/null
post "/$id/price" '{"productId":1,"version":1,"unitPriceSnapshot":110000,"reason":"Fixture receipt"}' >/dev/null
start planner "$old"
BREAD_REPLAY_VARIANT=baseline tests/candidate_tls.sh tests/linked_trip_browser.py
start planner "$fixed"
BREAD_REPLAY_VARIANT=fixed tests/candidate_tls.sh tests/linked_trip_browser.py
