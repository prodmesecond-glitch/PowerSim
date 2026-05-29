#!/usr/bin/env python3
"""Tiny dev server for Circuit Lab — serves static files over HTTP or HTTPS.

Examples
--------
    # Plain HTTP on http://0.0.0.0:8090/
    python3 server.py

    # HTTPS using a self-signed localhost cert
    ./generate_cert.sh           # one-time: produces cert.pem + key.pem
    python3 server.py --https    # https://localhost:8090/

Notes
-----
- The clipboard "Copy link" button in the app needs HTTPS (or localhost) to
  work without a prompt fallback. Run with --https when sharing.
- Self-signed certs cause a "Not secure" warning in browsers. Accept it once
  and you're in. For real internet sharing, terminate TLS with a real cert
  (Let's Encrypt) in front of this server, or host the static files on any
  static-hosting service.
"""

import argparse
import http.server
import socketserver
import ssl
import sys
from pathlib import Path


DEFAULT_PORT = 8090
DEFAULT_HOST = "0.0.0.0"


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    """SimpleHTTPRequestHandler that disables caching — so edits to
    index.html / app.js / styles.css show up on the next reload instead
    of being served from the browser cache."""

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()


def main():
    p = argparse.ArgumentParser(description="Dev server for Circuit Lab")
    p.add_argument("--host", default=DEFAULT_HOST,
                   help=f"bind address (default {DEFAULT_HOST})")
    p.add_argument("--port", type=int, default=DEFAULT_PORT,
                   help=f"port (default {DEFAULT_PORT})")
    p.add_argument("--https", action="store_true",
                   help="serve over HTTPS (needs --cert and --key)")
    p.add_argument("--cert", default="cert.pem",
                   help="TLS certificate file (default cert.pem)")
    p.add_argument("--key", default="key.pem",
                   help="TLS private key file (default key.pem)")
    args = p.parse_args()

    handler = NoCacheHandler
    # Allow re-binding the port immediately after Ctrl-C.
    socketserver.TCPServer.allow_reuse_address = True

    with socketserver.TCPServer((args.host, args.port), handler) as httpd:
        scheme = "http"
        if args.https:
            missing = [f for f in (args.cert, args.key) if not Path(f).exists()]
            if missing:
                sys.exit(
                    f"missing TLS file(s): {', '.join(missing)}\n"
                    f"Generate a self-signed cert first:\n"
                    f"  ./generate_cert.sh"
                )
            ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
            ctx.load_cert_chain(certfile=args.cert, keyfile=args.key)
            httpd.socket = ctx.wrap_socket(httpd.socket, server_side=True)
            scheme = "https"

        display_host = "localhost" if args.host in ("0.0.0.0", "127.0.0.1") else args.host
        print(f"Circuit Lab → {scheme}://{display_host}:{args.port}/")
        print("Press Ctrl-C to stop.")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nbye!")


if __name__ == "__main__":
    main()
