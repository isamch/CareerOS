#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [[ -z "${SUPABASE_ACCESS_TOKEN:-}" ]]; then
  echo "Missing SUPABASE_ACCESS_TOKEN."
  echo "Create one at https://supabase.com/dashboard/account/tokens"
  echo "The token needs auth_config_write + project_admin_write (or full access)."
  echo "Then run: SUPABASE_ACCESS_TOKEN='sbp_...' npm run setup:smtp"
  exit 1
fi

if [[ -z "${PROJECT_REF:-}" && -f .env.local ]]; then
  PROJECT_REF="$(sed -n 's#^NEXT_PUBLIC_SUPABASE_URL=https://\([a-z0-9]*\)\.supabase\.co.*#\1#p' .env.local | head -1)"
fi
: "${PROJECT_REF:?Set PROJECT_REF or add NEXT_PUBLIC_SUPABASE_URL to .env.local}"

if [[ -f .env.smtp.local ]]; then
  set -a
  # shellcheck disable=SC1091
  source .env.smtp.local
  set +a
fi

SMTP_EMAIL="${SMTP_EMAIL:-isamchajia@gmail.com}"
SMTP_SENDER_NAME="${SMTP_SENDER_NAME:-CareerOS}"
SMTP_PORT="${SMTP_PORT:-465}"

if [[ -z "${SMTP_APP_PASSWORD:-}" ]]; then
  read -r -s -p "Gmail app password for ${SMTP_EMAIL}: " SMTP_APP_PASSWORD
  echo
fi

payload="$(
  SMTP_EMAIL="$SMTP_EMAIL" \
  SMTP_SENDER_NAME="$SMTP_SENDER_NAME" \
  SMTP_PORT="$SMTP_PORT" \
  SMTP_APP_PASSWORD="$SMTP_APP_PASSWORD" \
  python3 - <<'PY'
import json
import os

print(json.dumps({
    "external_email_enabled": True,
    "smtp_admin_email": os.environ["SMTP_EMAIL"],
    "smtp_sender_name": os.environ["SMTP_SENDER_NAME"],
    "smtp_host": "smtp.gmail.com",
    "smtp_port": os.environ["SMTP_PORT"],
    "smtp_user": os.environ["SMTP_EMAIL"],
    "smtp_pass": os.environ["SMTP_APP_PASSWORD"],
}))
PY
)"

response_file="$(mktemp)"
trap 'rm -f "$response_file"' EXIT

http_code="$(
  curl -sS -o "$response_file" -w '%{http_code}' \
    -X PATCH "https://api.supabase.com/v1/projects/${PROJECT_REF}/config/auth" \
    -H "Authorization: Bearer ${SUPABASE_ACCESS_TOKEN}" \
    -H "Content-Type: application/json" \
    --data "$payload"
)"

if [[ "$http_code" != "200" ]]; then
  echo "Supabase rejected the SMTP update (HTTP ${http_code})."
  echo "The token needs the project_admin_write and auth_config_write scopes."
  python3 - "$response_file" <<'PY'
import json
import sys

try:
    data = json.load(open(sys.argv[1]))
    print(data.get("message") or data.get("error") or "No error message returned.")
except Exception:
    print("Could not parse the Supabase response.")
PY
  exit 1
fi

echo "SMTP configured for project ${PROJECT_REF}."
echo "Host: smtp.gmail.com:${SMTP_PORT} | Sender: ${SMTP_SENDER_NAME} <${SMTP_EMAIL}>"
echo "Next: open Authentication -> Emails -> Templates and paste supabase/email-templates/*.html"
echo "Then add https://<your-domain>/reset-password under Authentication -> URL Configuration."
