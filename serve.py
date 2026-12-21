"""Serve only River's web assets to local clients. No account or cloud services."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlsplit
from ipaddress import ip_address
import socket, subprocess, functools

ROOT = Path(__file__).resolve().parent / "dist"
ASSETS = {"/", "/index.html", "/app.js", "/positions.js", "/odds.js", "/noise.svg", "/icon.png", "/manifest.webmanifest"}

class River(SimpleHTTPRequestHandler):
    def send_head(self):
        if urlsplit(self.path).path not in ASSETS:
            self.send_error(404)
            return
        return super().send_head()

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy", "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' blob:; media-src 'self' blob:; frame-ancestors 'none'; connect-src 'self'")
        super().end_headers()

class PrivateServer(ThreadingHTTPServer):
    def verify_request(self, request, address):
        return ip_address(address[0]).is_private

if __name__ == "__main__":
    host = socket.gethostname()
    try:
        host = subprocess.check_output(["scutil", "--get", "LocalHostName"], text=True).strip()+".local"
    except (OSError, subprocess.CalledProcessError):
        pass
    with PrivateServer(("", 8787), functools.partial(River, directory=str(ROOT))) as server:
        print(f"Phone on the same Wi-Fi: http://{host}:8787/", flush=True)
        print("Mac: http://localhost:8787/   •   Ctrl+C to stop", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
