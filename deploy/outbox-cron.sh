#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-https://preston.gsi.co.id}"
ADMIN_EMAIL="${ADMIN_EMAIL:?ADMIN_EMAIL wajib diisi}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:?ADMIN_PASSWORD wajib diisi}"

COOKIE_JAR="$(mktemp)"
trap 'rm -f "$COOKIE_JAR"' EXIT

curl -fsS -c "$COOKIE_JAR" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"${ADMIN_EMAIL}\",\"password\":\"${ADMIN_PASSWORD}\"}" \
  "${BASE_URL}/api/v1/auth/login" >/dev/null

curl -fsS -b "$COOKIE_JAR" -X POST "${BASE_URL}/api/v1/admin/outbox/process"
echo ""
