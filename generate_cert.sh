#!/usr/bin/env bash
# Generates a self-signed TLS cert for local dev so server.py can serve HTTPS.
# Browsers will show a "Not secure" warning the first time — accept it once
# and the page loads. The cert is valid for 365 days.

set -euo pipefail
cd "$(dirname "$0")"

if ! command -v openssl >/dev/null 2>&1; then
    echo "openssl is required but not installed." >&2
    exit 1
fi

openssl req -x509 -newkey rsa:2048 -days 365 -nodes \
    -keyout key.pem -out cert.pem \
    -subj "/CN=localhost" \
    -addext "subjectAltName=DNS:localhost,IP:127.0.0.1" \
    2>/dev/null

chmod 600 key.pem
echo "Created cert.pem + key.pem"
echo "Run: python3 server.py --https"
