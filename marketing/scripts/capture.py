import os
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "marketing" / "screenshots"
OUT.mkdir(parents=True, exist_ok=True)

HIDE_DEVTOOLS_CSS = """
[data-nextjs-dialog-overlay],
[data-nextjs-dialog],
nextjs-portal,
#__next-build-indicator {
  display: none !important;
}
"""

HIDE_NAV_CSS = HIDE_DEVTOOLS_CSS + """
header.fixed {
  display: none !important;
}
"""

def main():
    with sync_playwright() as p:
        browser = p.chromium.launch()
        # 1. Capture web app sections at 1440x900, 2x device scale for crispness
        page = browser.new_page(viewport={"width": 1440, "height": 900}, device_scale_factor=2)
        page.goto("http://localhost:3000", wait_until="load")
        page.add_style_tag(content=HIDE_DEVTOOLS_CSS)
        page.evaluate("() => document.fonts.ready")
        page.wait_for_timeout(1500)

        # Capture hero
        page.screenshot(path=str(OUT / "web-hero.png"))
        page.add_style_tag(content=HIDE_NAV_CSS)

        # Capture #demo (Browser chrome + X post + SidepanelDigitalTwin)
        demo = page.locator("#demo")
        if demo.count() > 0:
            demo.scroll_into_view_if_needed()
            page.wait_for_timeout(800)
            # Try capturing the inner browser mockup container inside #demo
            browser_frame = demo.locator(".rounded-2xl, .rounded-\\[20px\\], .rounded-craft-outer").first
            if browser_frame.count() > 0:
                browser_frame.screenshot(path=str(OUT / "demo-studio.png"))
            else:
                demo.screenshot(path=str(OUT / "demo-studio.png"))

            # Also capture just the SidepanelDigitalTwin if identifiable
            sidepanel_twin = demo.locator("aside, [data-sidepanel-twin], .sidepanel-twin").first
            if sidepanel_twin.count() > 0:
                sidepanel_twin.screenshot(path=str(OUT / "sidepanel-twin.png"))

            # Click "Adjust" inside sidepanel to capture controls state
            adjust_btn = demo.get_by_role("button", name="Adjust")
            if adjust_btn.count() > 0:
                adjust_btn.first.click()
                page.wait_for_timeout(500)
                if sidepanel_twin.count() > 0:
                    sidepanel_twin.screenshot(path=str(OUT / "sidepanel-adjust.png"))
                page.keyboard.press("Escape")
                page.wait_for_timeout(300)

            # Click "Engineering take" tab to capture a second scenario
            eng_tab = demo.get_by_role("button", name="Engineering take")
            if eng_tab.count() > 0:
                eng_tab.first.click()
                page.wait_for_timeout(500)
                if browser_frame.count() > 0:
                    browser_frame.screenshot(path=str(OUT / "demo-engineering.png"))

        # Capture #why-onereply
        why = page.locator("#why-onereply")
        if why.count() > 0:
            why.scroll_into_view_if_needed()
            page.wait_for_timeout(700)
            why.screenshot(path=str(OUT / "why-onereply.png"))

        # Capture #features
        features = page.locator("#features")
        if features.count() > 0:
            features.scroll_into_view_if_needed()
            page.wait_for_timeout(700)
            features.screenshot(path=str(OUT / "features-bento.png"))

        # 2. Capture actual extension sidepanel.html
        ext_page = browser.new_page(viewport={"width": 400, "height": 760}, device_scale_factor=2)
        ext_url = (ROOT / "extension" / "sidepanel.html").as_uri()
        ext_page.goto(ext_url, wait_until="load")
        ext_page.evaluate("() => document.fonts.ready")
        ext_page.wait_for_timeout(1000)
        ext_page.screenshot(path=str(OUT / "extension-sidepanel.png"))

        browser.close()
    print("Captured screenshots:", [f.name for f in sorted(OUT.glob("*.png"))])

if __name__ == "__main__":
    main()
