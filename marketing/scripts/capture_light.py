from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "marketing" / "screenshots"
OUT.mkdir(parents=True, exist_ok=True)

HIDE_NAV_CSS = """
[data-nextjs-dialog-overlay],
[data-nextjs-dialog],
nextjs-portal,
#__next-build-indicator,
header.fixed {
  display: none !important;
}
"""

def main():
    with sync_playwright() as p:
        browser = p.chromium.launch()
        context = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=2)
        context.add_init_script("localStorage.setItem('onereply-theme', 'light');")
        page = context.new_page()
        page.goto("http://localhost:3000", wait_until="load")
        page.evaluate("""() => {
            document.documentElement.classList.remove('dark');
            document.documentElement.classList.add('light');
            return document.fonts.ready;
        }""")
        page.add_style_tag(content=HIDE_NAV_CSS)
        page.wait_for_timeout(1200)

        demo = page.locator("#demo")
        if demo.count() > 0:
            demo.scroll_into_view_if_needed()
            page.wait_for_timeout(700)
            browser_frame = demo.locator(".craft-frame, .rounded-2xl, .rounded-\\[20px\\], .rounded-craft-outer").first
            if browser_frame.count() > 0:
                browser_frame.screenshot(path=str(OUT / "demo-studio-light.png"))
            else:
                demo.screenshot(path=str(OUT / "demo-studio-light.png"))
            sidepanel_twin = demo.locator("aside, [data-sidepanel-twin], .sidepanel-twin").first
            if sidepanel_twin.count() > 0:
                sidepanel_twin.screenshot(path=str(OUT / "sidepanel-twin-light.png"))
            adjust_btn = demo.get_by_role("button", name="Adjust")
            if adjust_btn.count() > 0:
                adjust_btn.first.click()
                page.wait_for_timeout(500)
                if sidepanel_twin.count() > 0:
                    sidepanel_twin.screenshot(path=str(OUT / "sidepanel-adjust-light.png"))
                page.keyboard.press("Escape")
                page.wait_for_timeout(200)

        why = page.locator("#why-onereply")
        if why.count() > 0:
            why.scroll_into_view_if_needed()
            page.wait_for_timeout(600)
            why.screenshot(path=str(OUT / "why-onereply-light.png"))

        features = page.locator("#features")
        if features.count() > 0:
            features.scroll_into_view_if_needed()
            page.wait_for_timeout(600)
            features.screenshot(path=str(OUT / "features-bento-light.png"))

        browser.close()
    print("Captured light screenshots:", [f.name for f in sorted(OUT.glob("*-light.png"))])

if __name__ == "__main__":
    main()
