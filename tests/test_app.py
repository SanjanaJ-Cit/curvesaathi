"""Smoke test: the app loads the demo road, opens the GPX and warns during a ride."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={"width": 1280, "height": 720}); errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto((root / "app/index.html").as_uri()); pg.click("#demo")
    n = pg.locator("#rows tr").count(); print("curves:", n, pg.inner_text("#status"))
    pg.set_input_files("#file", str(root / "data/demo_road_synthetic.gpx")); print("gpx:", pg.inner_text("#status"))
    pg.click("#ride"); pg.wait_for_selector("#alert.warn", timeout=30000); print(pg.inner_text("#alert"))
    pg.screenshot(path=str(root / "results/app_screenshot.png"))
    with pg.expect_download() as d: pg.click("#csv")
    d.value.save_as(root / "results/sample_sign_list.csv"); assert n > 0 and not errors, errors
    print("PASS"); b.close()
