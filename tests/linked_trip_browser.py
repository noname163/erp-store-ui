"""Exercise the selected static bundle over trusted TLS with Spring on loopback."""
import json
import os
from http.client import HTTPConnection
from pathlib import Path
from subprocess import check_output

from playwright.sync_api import sync_playwright, expect
from same_origin_browser import Proxy, serve


class SpringProxy(Proxy):
    def forward(self):
        upstream = HTTPConnection("127.0.0.1", 18188, timeout=15)
        try:
            body = self.rfile.read(int(self.headers.get("Content-Length", 0)))
            upstream.request(self.command, self.path, body, {"Content-Type": "application/json"})
            response = upstream.getresponse()
            self.send_response(response.status)
            self.send_header("Content-Type", response.getheader("Content-Type", "application/octet-stream"))
            self.end_headers()
            self.wfile.write(response.read())
        finally:
            upstream.close()

    do_GET = do_POST = do_PATCH = do_PUT = do_DELETE = forward


def snapshot():
    # Capture the linked stop (including assignee), its immutable review and price
    # history, allocations and load. Header fields are compared separately.
    tables = ("bread_delivery", "delivery_change_history", "delivery_reconciliation_review_history",
              "delivery_customer_allocation", "delivery_load_plan")
    queries = [f"(select jsonb_agg(to_jsonb(t) order by id) from {table} t)" for table in tables]
    queries.append("(select to_jsonb(d) from delivery d where id=1)")
    sql = "select jsonb_build_array(" + ",".join(queries) + ")"
    return json.loads(check_output(["docker", "exec", os.environ["BREAD_TEST_CONTAINER"],
        "psql", "-U", "bread_test", "-d", "bread_mvp_browser", "-Atc", sql]))


def main():
    tls = Path(os.environ["BREAD_TEST_TLS"])
    fixed = os.environ["BREAD_REPLAY_VARIANT"] == "fixed"
    with serve(SpringProxy, tls) as port, sync_playwright() as pw:
        origin = f"https://127.0.0.1:{port}"
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
                                     env={**os.environ, "HOME": str(tls / "browser")})
        page = browser.new_page()
        page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(origin + "/") else r.abort())
        page.goto(origin)
        nav = page.locator(".sidebar__nav")
        nav.get_by_role("button", name="Deliveries", exact=True).click()
        page.get_by_role("button", name="Edit 1", exact=True).click()
        expect(page.get_by_role("textbox", name="Delivery Code", exact=True)).to_have_value("DEL-2026-0001")
        before = snapshot()
        assert before[0] and before[1] and before[2], "expected seeded stop and histories"
        url = origin + "/api/store/deliveries/1"
        if fixed:
            page.route(url, lambda r: r.fulfill(status=409, content_type="application/json",
                body='{"message":"Different write conflict"}'))
            page.get_by_role("button", name="Save Plan").click()
            expect(page.get_by_text("Different write conflict")).to_be_visible()
            expect(page.get_by_role("button", name="Open this trip in Bread stops")).to_have_count(0)
            page.unroute(url)
        with page.expect_response(lambda r: r.url == url and r.request.method == "PUT") as result:
            page.get_by_role("button", name="Save Plan").click()
        assert result.value.status == 409, result.value.text()
        assert snapshot() == before
        print("PASS legacy Edit PUT 409; full trip, stops, assignments and nonempty histories equal")
        link = page.get_by_role("button", name="Open this trip in Bread stops")
        if fixed:
            link.click()
        else:
            expect(link).to_have_count(0)
            nav.get_by_role("button", name="Bread stops").click()
            page.get_by_label("Vehicle trip").select_option("1")
        expect(page.get_by_label("Vehicle trip")).to_have_value("1")
        expect(page.get_by_label("Route name")).to_have_value(before[-1]["route_name"])
        assert snapshot() == before
        route = "Reviewed " + os.environ["BREAD_REPLAY_VARIANT"]
        page.get_by_label("Route name").fill(route)
        with page.expect_response(lambda r: r.request.method == "PATCH") as edited:
            page.get_by_role("button", name="Save trip details").click()
        assert edited.value.status == 200
        after = snapshot()
        assert before[:-1] == after[:-1] and after[-1]["route_name"] == route
        assert after[-1]["planning_revision"] == before[-1]["planning_revision"] + 1
        changed = {k for k in before[-1] if before[-1][k] != after[-1][k]}
        assert changed <= {"route_name", "planning_revision", "updated_at"}, changed
        def replay(path, method, body):
            return page.evaluate("""async ([path,method,body]) => (await fetch(path,{
              method,headers:{'Content-Type':'application/json'},body:body && JSON.stringify(body)})).status""",
              [path, method, body])
        assert replay("/api/v1/deliveries/trips/1","PATCH",edited.value.request.post_data_json) == 409
        assert replay("/api/store/deliveries/1","DELETE",None) == 409
        assert snapshot() == after
        print("PASS revisioned PATCH preserved ID, assignee, linked stop and history; stale PATCH and DELETE 409")
        if fixed:
            nav.get_by_role("button", name="Deliveries", exact=True).click()
            page.get_by_role("button", name="Edit 2", exact=True).click()
            # An unrelated 409 must not offer navigation for this unlinked trip.
            page.route("**/api/store/deliveries/2", lambda r: r.fulfill(status=409,
                content_type="application/json",body='{"message":"Other conflict"}')
                if r.request.method=="PUT" else r.continue_())
            page.get_by_role("button", name="Save Plan").click()
            expect(page.get_by_text("Other conflict")).to_be_visible()
            expect(link).to_have_count(0)
            page.unroute("**/api/store/deliveries/2")
            with page.expect_response(lambda r: r.request.method=="PUT") as normal:
                page.get_by_role("button", name="Save Plan").click()
            assert normal.value.ok, normal.value.text()
            print("PASS unrelated 409 has no shortcut; unlinked legacy trip saves")
        browser.close()


if __name__ == "__main__":
    main()
