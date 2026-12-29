"""Black-box check of an NSH static Web package. Requires Python Playwright."""
import argparse
import mimetypes
from pathlib import Path
from urllib.parse import unquote, urlsplit

from playwright.sync_api import expect, sync_playwright


def check(browser, root):
    # Resolve only this package's files without opening a port or reading the store.
    def serve(route):
        url = urlsplit(route.request.url)
        path = (root / (unquote(url.path).lstrip("/") or "index.html")).resolve()
        if url.hostname != "localhost" or not path.is_relative_to(root) or not path.is_file():
            route.abort()
            return
        types = {".wasm": "application/wasm", ".js": "text/javascript", ".html": "text/html; charset=utf-8"}
        route.fulfill(path=str(path), content_type=types.get(path.suffix, mimetypes.guess_type(path)[0]))

    page = browser.new_page(viewport={"width": 1280, "height": 800}, service_workers="block")
    page.set_default_timeout(10000)
    page.route("**/*", serve)
    page.goto("http://localhost/")
    page.get_by_role("tab", name="订单", exact=True).click()
    grid = page.get_by_role("grid", name="订单", exact=True)
    combo = page.get_by_role("combobox", name="状态", exact=True)
    expect(combo.get_by_test_id("orders-status-filter:value")).to_have_text("全部")

    def cell(key, column):
        return grid.get_by_test_id(f"maomi-cell:orders-data-table:{key}:{column}")

    def verify(key, status):
        expect(cell(key, "id")).to_have_text(key)
        expect(cell(key, "status")).to_have_text(status)
        expect(cell(key, "status")).to_have_attribute("aria-description", key + " · 状态")

    verify("ORD-2026-1039", "已取消")
    verify("ORD-2026-1042", "处理中")
    grid.get_by_role("button", name="按客户升序排列").click()
    expect(grid.get_by_role("button", name="按客户降序排列")).to_be_visible()
    verify("ORD-2026-1039", "已取消")
    page.get_by_role("button", name="下一页", exact=True).click()
    expect(page.get_by_text("26–50 / 53", exact=True)).to_be_visible()
    expect(cell("ORD-2026-1039", "status")).to_have_count(0)
    page.get_by_role("textbox", name="搜索", exact=True).fill("ORD-2026-1039")
    expect(page.get_by_text("1–1 / 1", exact=True)).to_be_visible()
    verify("ORD-2026-1039", "已取消")
    print("PASS", browser.version, "frozen cells, select anchor, sort, page and search")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("package", type=Path, help="Directory containing the packaged index.html")
    parser.add_argument("--channel", help="Installed Chromium channel, e.g. msedge")
    args = parser.parse_args()
    root = args.package.resolve()
    if not (root / "index.html").is_file():
        parser.error("Missing index.html")
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=args.channel, headless=True)
        try:
            check(browser, root)
        finally:
            browser.close()
