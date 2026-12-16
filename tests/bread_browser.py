"""Run separately for planner, driver and manager against the local BE test fixture."""
import os
import sys
from playwright.sync_api import sync_playwright, expect

role = sys.argv[1]
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH", "/usr/bin/chromium"))
    page = browser.new_page(viewport={"width": 1440, "height": 1000})
    page.goto("http://127.0.0.1:18188", wait_until="domcontentloaded")
    page.locator(".sidebar__nav").get_by_role("button", name="Bread stops").click()
    page.get_by_label("Vehicle trip").select_option("1")
    if role == "planner":
        page.get_by_label("Customer", exact=True).select_option("1")
        page.get_by_label("Assigned employee reference").fill("driver")
        def lose_plan_response(route):
            assert route.fetch().ok
            route.abort()
        page.route("**/api/v1/deliveries", lose_plan_response, times=1)
        page.get_by_role("button", name="Plan stop").click()
        expect(page.get_by_role("alert")).to_be_visible()
        page.reload()
        page.locator(".sidebar__nav").get_by_role("button", name="Bread stops").click()
        page.get_by_role("button", name="Retry saved stop plan").click()
        expect(page.get_by_role("status")).to_have_text("Stop planned.")
        row = page.get_by_role("button", name="DRAFT")
        expect(row).to_have_count(1)
        page.get_by_label("Route name").fill("Fixture route")
        page.get_by_role("button", name="Save trip details").click()
        expect(page.get_by_role("status")).to_have_text("Trip updated.")
        page.reload(wait_until="domcontentloaded")
        page.locator(".sidebar__nav").get_by_role("button", name="Bread stops").click()
        page.get_by_label("Vehicle trip").select_option("1")
        expect(row).to_have_count(1)
        expect(page.get_by_label("Route name")).to_have_value("Fixture route")
        row.click()
        expect(page.locator("article h2")).to_contain_text("#1")
        page.get_by_label("Customer", exact=True).select_option("1")
        page.get_by_label("Assigned employee reference").fill("driver")
        page.get_by_label("Delivery date").fill("1900-01-01")
        page.get_by_role("button", name="Plan stop").click()
        expect(row).to_have_count(2)
    elif role == "driver":
        page.get_by_role("button", name="DRAFT").last.click()
        page.get_by_label("Product", exact=True).select_option("1")
        page.get_by_label("Delivered", exact=True).fill("1")
        page.get_by_role("button", name="Confirm stop").click()
        expect(page.get_by_role("alert")).to_have_text("No price is effective on the delivery date. The stop remains in draft.")
        expect(page.get_by_role("button", name="DRAFT")).to_have_count(2)
        page.get_by_role("button", name="DRAFT").first.click()
        page.get_by_label("Product", exact=True).select_option("1")
        page.get_by_label("Delivered", exact=True).fill("2")
        page.get_by_role("button", name="Add payment").click()
        page.get_by_label("Amount", exact=True).fill("100")
        page.get_by_label("Reason for any discrepancy").fill("Cash short")
        # The server commits the normal request. Simulate losing only its HTTP response.
        def lose_response(route):
            response = route.fetch()
            assert response.ok
            route.abort()
        page.route("**/api/v1/deliveries/confirm", lose_response, times=1)
        page.get_by_role("button", name="Confirm stop").click()
        page.get_by_role("button", name="Retry confirmation").click()
        expect(page.get_by_role("status")).to_contain_text("Confirmed")
        expect(page.get_by_text("UNDERPAID · PENDING_REVIEW")).to_be_visible()
    elif role == "manager":
        page.get_by_role("button", name="CONFIRMED").last.click()
        expect(page.get_by_text("Confirmation reason: Cash short")).to_be_visible()
        amounts = page.get_by_text("Sales ", exact=False).all_text_contents()
        page.get_by_label("Review note").fill("Reviewed receipt")
        page.get_by_role("button", name="Approve discrepancy").click()
        expect(page.get_by_text("UNDERPAID · APPROVED")).to_be_visible()
        assert page.get_by_text("Sales ", exact=False).all_text_contents() == amounts
        expect(page.get_by_text("Manager note: Reviewed receipt")).to_be_visible()
        page.get_by_label("Confirmed product").select_option("1")
        page.get_by_label("Corrected price").fill("50")
        page.get_by_label("Correction reason").fill("Correct sale price")
        page.get_by_role("button", name="Save price correction").click()
        expect(page.get_by_text("PAID · NOT_REQUIRED")).to_be_visible()
        expect(page.get_by_text("Price correction reason: Correct sale price")).to_be_visible()
    else:
        raise ValueError("Unknown fixture role")
    print(f"PASS Chromium {role}: real UI + API + PostgreSQL")
    browser.close()
