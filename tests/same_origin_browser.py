"""Serve dist unchanged through a loopback proxy and exercise both clients from the menu."""
import json
import os
import re
import ssl
from contextlib import contextmanager
from functools import partial
from http.client import HTTPConnection
from http.server import BaseHTTPRequestHandler, SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright


@contextmanager
def serve(handler, tls=None):
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        if tls:
            context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
            context.load_cert_chain(tls / "server.pem", tls / "server.key")
            server.socket = context.wrap_socket(server.socket, server_side=True)
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield server.server_port
        finally:
            server.shutdown()
            thread.join()


class Fixture(BaseHTTPRequestHandler):
    failure = None
    seen = []

    def do_GET(self):
        url = urlsplit(self.path)
        self.seen.append((self.path, self.headers.get("Authorization")))
        status, kind = 200, "application/json"
        if self.failure and url.path == self.failure[0]:
            _, status, kind, data = self.failure
        elif url.path in ("/api/store/customers", "/api/store/products", "/api/store/deliveries"):
            rows = [{"id": 17, "deliveryCode": "Fixture trip"}] if url.path.endswith("/deliveries") else []
            data = {"content": rows, "totalPages": 1}
        elif url.path == "/api/v1/deliveries" and parse_qs(url.query) == {"tripId": ["17"]}:
            data = {"data": [{"id": 9, "customer_name": "Fixture stop", "status": "DRAFT"}]}
        elif url.path == "/api/v1/deliveries/trips/17":
            data = {"data": {"canEdit": False}}
        else:
            status, data = 404, {"error": "Unknown fixture route"}
        self.send_response(status)
        self.send_header("Content-Type", kind)
        self.end_headers()
        self.wfile.write((json.dumps(data) if kind == "application/json" else data).encode())


class Proxy(SimpleHTTPRequestHandler):
    def do_GET(self):
        if not self.path.startswith("/api/"):
            return super().do_GET()
        upstream = HTTPConnection("127.0.0.1", self.upstream_port, timeout=5)
        try:
            upstream.request("GET", self.path, headers=dict(self.headers))
            response = upstream.getresponse()
            self.send_response(response.status)
            self.send_header("Content-Type", response.getheader("Content-Type"))
            self.end_headers()
            self.wfile.write(response.read())
        finally:
            upstream.close()


def check(browser, origin, failure=None, message=None):
    Fixture.failure = failure
    Fixture.seen.clear()
    page = browser.new_page()
    origins = set()
    assets = set()

    def asset(response):
        path = urlsplit(response.url).path
        if response.status == 200 and re.fullmatch(r"/assets/[^/]+-[\w-]{8,}\.(css|js)", path):
            assets.add(path)

    page.on("response", asset)
    def isolate(route):
        target = urlsplit(route.request.url)
        if route.request.resource_type in ("xhr", "fetch"):
            origins.add(target.netloc)
        if target.netloc == urlsplit(origin).netloc:
            route.continue_()
        else:
            route.abort()
    page.route("**/*", isolate)
    try:
        page.goto(origin)
        page.locator(".sidebar__nav").get_by_role("button", name="Bread stops").click()
        if not failure or failure[0].startswith("/api/v1/"):
            page.get_by_label("Vehicle trip").select_option("17")
        if message:
            expect(page.get_by_role("alert")).to_have_text(message)
        else:
            expect(page.get_by_role("button", name="Fixture stop")).to_be_visible()
            for suffix in (".js", ".css"):
                assert any(path.endswith(suffix) for path in assets), assets
            print("Loaded", *sorted(assets))
            assert any(path == "/api/v1/deliveries?tripId=17" for path, _ in Fixture.seen)
            assert any(path.startswith("/api/store/deliveries?") and
                       parse_qs(urlsplit(path).query) == {"page": ["0"], "size": ["100"]}
                       for path, _ in Fixture.seen)
        assert origins == {urlsplit(origin).netloc}, origins
        assert all(auth is None for _, auth in Fixture.seen)
        print("PASS", message or "same-origin ERP catalog and Bread stop JSON")
    finally:
        page.close()


if __name__ == "__main__":
    dist = Path(__file__).resolve().parents[1] / "dist"
    assert (dist / "index.html").is_file(), "Build the UI before running this test"
    with serve(Fixture) as upstream_port:
        Proxy.upstream_port = upstream_port
        tls = Path(os.environ["BREAD_TEST_TLS"]) if "BREAD_TEST_TLS" in os.environ else None
        browser_env = dict(os.environ)
        if tls:
            browser_env["HOME"] = str(tls / "browser")
        with serve(partial(Proxy, directory=str(dist)), tls) as port, sync_playwright() as playwright:
            browser = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), env=browser_env)
            origin = f"{'https' if tls else 'http'}://127.0.0.1:{port}"
            check(browser, origin)
            for path in ("/api/store/deliveries", "/api/v1/deliveries"):
                for status, msg in ((401, "Authentication required"), (403, "Forbidden")):
                    check(browser, origin, (path, status, "application/json", {"message": msg}), msg)
                check(browser, origin, (path, 200, "text/html", "<html>SPA</html>"),
                      "Expected a JSON API response (HTTP 200)")
            browser.close()
