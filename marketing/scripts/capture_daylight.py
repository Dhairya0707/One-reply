from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "marketing" / "screenshots"
OUT.mkdir(parents=True, exist_ok=True)

HIDE_CSS = """
[data-nextjs-dialog-overlay],
[data-nextjs-dialog],
nextjs-portal,
#__next-build-indicator {
  display: none !important;
}
.daylight .mast-wrap {
  position: relative !important;
}
"""


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(
            viewport={"width": 1440, "height": 960},
            device_scale_factor=2,
        )
        page.goto("http://localhost:3000", wait_until="load")
        page.add_style_tag(content=HIDE_CSS)
        page.evaluate("() => document.fonts.ready")
        page.wait_for_timeout(1800)

        # 1. Above-the-fold Hero + Demo
        page.screenshot(path=str(OUT / "daylight-hero.png"))

        # 2. Interactive Demo browser mockup (#demo)
        demo = page.locator("#demo")
        demo.scroll_into_view_if_needed()
        page.wait_for_timeout(500)
        demo.screenshot(path=str(OUT / "daylight-demo.png"))

        # Click "Insert into reply" to capture inserted state
        insert_btn = demo.get_by_role("button", name="Insert into reply")
        if insert_btn.count() > 0:
            insert_btn.click()
            page.wait_for_timeout(500)
            demo.screenshot(path=str(OUT / "daylight-demo-inserted.png"))

        # Capture just the right side panel (#demo-panel)
        panel = page.locator("#demo-panel")
        if panel.count() > 0:
            panel.screenshot(path=str(OUT / "daylight-demo-panel.png"))

        # 3. Thread scene (#how-it-works .thread-scene)
        thread_scene = page.locator("#how-it-works .thread-scene")
        if thread_scene.count() > 0:
            thread_scene.scroll_into_view_if_needed()
            page.wait_for_timeout(500)
            thread_scene.screenshot(path=str(OUT / "daylight-thread-scene.png"))

        # 4. Inline X composer tools (#inline-tools .inline-box)
        inline_box = page.locator("#inline-tools .inline-box")
        if inline_box.count() > 0:
            inline_box.scroll_into_view_if_needed()
            page.wait_for_timeout(500)
            inline_box.screenshot(path=str(OUT / "daylight-inline-box.png"))

        # 5. Voice Studio card (#features .voice-page and full #features)
        voice_page = page.locator("#features .voice-page")
        if voice_page.count() > 0:
            voice_page.scroll_into_view_if_needed()
            page.wait_for_timeout(500)
            voice_page.screenshot(path=str(OUT / "daylight-voice-card.png"))
        voice_section = page.locator("#features")
        if voice_section.count() > 0:
            voice_section.screenshot(path=str(OUT / "daylight-voice-section.png"))

        # 6. Why not ChatGPT comparison sheet (#why-onereply .vs-sheet)
        vs_sheet = page.locator("#why-onereply .vs-sheet")
        if vs_sheet.count() > 0:
            vs_sheet.scroll_into_view_if_needed()
            page.wait_for_timeout(500)
            vs_sheet.screenshot(path=str(OUT / "daylight-vs-sheet.png"))

        # 7. Footer CTA card (.take-cta-card)
        cta_card = page.locator(".take-cta-card")
        if cta_card.count() > 0:
            cta_card.scroll_into_view_if_needed()
            page.wait_for_timeout(500)
            cta_card.screenshot(path=str(OUT / "daylight-cta-card.png"))

        browser.close()
    print("Captured:", [f.name for f in sorted(OUT.glob("daylight-*.png"))])


if __name__ == "__main__":
    main()
