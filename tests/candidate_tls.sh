#!/usr/bin/env bash
# Create an ephemeral CA, a loopback-only server certificate and a test browser trust store.
set -euo pipefail
umask 077
tls=$(mktemp -d)
trap 'rm -rf "$tls"' EXIT
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj '/CN=Bread candidate test CA' \
  -addext 'basicConstraints=critical,CA:TRUE' -addext 'keyUsage=critical,keyCertSign' \
  -keyout "$tls/ca.key" -out "$tls/ca.pem" 2>/dev/null
openssl req -new -newkey rsa:2048 -nodes -subj '/CN=127.0.0.1' \
  -keyout "$tls/server.key" -out "$tls/server.csr" 2>/dev/null
printf '%s\n' 'basicConstraints=CA:FALSE' 'subjectAltName=IP:127.0.0.1' 'extendedKeyUsage=serverAuth' > "$tls/extensions"
openssl x509 -req -days 1 -in "$tls/server.csr" -CA "$tls/ca.pem" -CAkey "$tls/ca.key" \
  -CAcreateserial -extfile "$tls/extensions" -out "$tls/server.pem"
mkdir -p "$tls/browser/.pki/nssdb"
certutil -N --empty-password -d "sql:$tls/browser/.pki/nssdb"
certutil -A -n candidate-ca -t 'C,,' -d "sql:$tls/browser/.pki/nssdb" -i "$tls/ca.pem"
BREAD_TEST_TLS="$tls" python "${1:-tests/same_origin_browser.py}"
