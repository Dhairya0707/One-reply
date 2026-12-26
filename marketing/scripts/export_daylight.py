import base64
import shutil
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
MKT = ROOT / "marketing"
SHOTS = MKT / "screenshots"
PUBLIC = ROOT / "apps" / "web" / "public"
EXPORTS_CWS = MKT / "exports" / "chrome-store"
EXPORTS_SOC = MKT / "exports" / "social"
EXPORTS_OG = MKT / "exports" / "og-ready"
TEMPLATES = MKT / "templates"
PREVIEW = MKT / "preview"

for d in (EXPORTS_CWS, EXPORTS_SOC, EXPORTS_OG, TEMPLATES, PREVIEW):
    d.mkdir(parents=True, exist_ok=True)

ICON_SVG = (MKT / "brand" / "logos" / "icon.svg").read_text()

X_MARK_SVG = """<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="display:inline-block;vertical-align:-0.1em;height:0.86em;width:0.86em;">
  <path fill-rule="evenodd" d="M18.9 2H22l-7.1 8.1L23.3 22h-6.6l-5.2-7.2L5.2 22H2l8-9.1L2 2h6.8l4.7 6.4L18.9 2ZM17.8 20h1.8L7.8 3.9H5.9Z" />
</svg>"""

PAPER_PLANE_SVG = """<svg viewBox="0 0 320 180" fill="none" aria-hidden="true">
  <path d="M0 150C96 161 172 81 123 74S69 182 242 62" stroke="#3470a9" stroke-width="1.8" stroke-dasharray="5 7" stroke-linecap="round" />
  <g transform="translate(201 31) rotate(-12)">
    <path d="M0 16L103 0 38 36 31 60Z" fill="#b2d2ed" />
    <path d="M0 16L103 0 29 28Z" fill="white" />
    <path d="M31 60L38 36 103 0Z" fill="#729abc" />
    <path d="M38 36L103 0 65 58Z" fill="white" />
  </g>
</svg>"""

CHROME_ICON_SVG = """<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <circle cx="12" cy="12" r="9" />
  <circle cx="12" cy="12" r="3" />
  <line x1="12" y1="9" x2="20.4" y2="9" />
  <line x1="9.4" y1="13.5" x2="5.2" y2="6.2" />
  <line x1="14.6" y1="13.5" x2="10.4" y2="20.8" />
</svg>"""

CHECK_ICON_SVG = """<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <polyline points="20 6 9 17 4 12" />
</svg>"""


def b64_file(path: Path, mime: str) -> str:
    return f"data:{mime};base64,{base64.b64encode(path.read_bytes()).decode('ascii')}"


def b64_shot(name: str) -> str:
    return b64_file(SHOTS / name, "image/png")


def b64_font(rel_path: str) -> str:
    return b64_file(ROOT / "apps" / "web" / "src" / "app" / "fonts" / rel_path, "font/ttf")


SKY_DATA_URI = b64_file(PUBLIC / "reply-sky.webp", "image/webp")
HILLS_DATA_URI = b64_file(PUBLIC / "ink-hills.svg", "image/svg+xml")

BASE_CSS = f"""
@font-face {{
  font-family: 'JetBrains Mono';
  src: url('{b64_font("jetbrains-mono-400.ttf")}') format('truetype');
  font-weight: 400;
}}
@font-face {{
  font-family: 'JetBrains Mono';
  src: url('{b64_font("jetbrains-mono-500.ttf")}') format('truetype');
  font-weight: 500;
}}
@font-face {{
  font-family: 'JetBrains Mono';
  src: url('{b64_font("jetbrains-mono-600.ttf")}') format('truetype');
  font-weight: 600;
}}
@font-face {{
  font-family: 'Caveat';
  src: url('{b64_font("caveat-500.ttf")}') format('truetype');
  font-weight: 500;
}}
@font-face {{
  font-family: 'Caveat';
  src: url('{b64_font("caveat-600.ttf")}') format('truetype');
  font-weight: 600;
}}

* {{ box-sizing: border-box; margin: 0; padding: 0; }}
html, body {{
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #ffffff;
  color: #112739;
  font-family: 'Satoshi', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}}

/* Daylight Sky Canvas */
.canvas-sky {{
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background:
    linear-gradient(180deg, #ffffff 0%, rgba(255,255,255,0.92) 14%, rgba(255,255,255,0.44) 44%, rgba(255,255,255,0.02) 76%),
    url('{SKY_DATA_URI}') center bottom / cover no-repeat;
  background-color: #d9f1ff;
}}

.canvas-sky-soft {{
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background:
    linear-gradient(180deg, #ffffff 0%, rgba(255,255,255,0.96) 24%, rgba(255,255,255,0.68) 58%, rgba(255,255,255,0.16) 88%),
    url('{SKY_DATA_URI}') center bottom / cover no-repeat;
  background-color: #edf7ff;
}}

.canvas-sky-right {{
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background:
    linear-gradient(108deg, #ffffff 0%, rgba(255,255,255,0.94) 38%, rgba(255,255,255,0.52) 66%, rgba(255,255,255,0.08) 100%),
    linear-gradient(180deg, rgba(255,255,255,0.65) 0%, rgba(255,255,255,0) 42%),
    url('{SKY_DATA_URI}') center bottom / cover no-repeat;
  background-color: #e4f4ff;
}}

.canvas-paper {{
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background:
    radial-gradient(ellipse 85% 65% at 88% 12%, rgba(255, 255, 255, 0.72) 0%, rgba(250, 245, 234, 0) 65%),
    linear-gradient(180deg, #fdfbf6 0%, #faf5ea 100%);
}}

.canvas-hills {{
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #ffffff;
}}
.canvas-hills::after {{
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 220px;
  background: url('{HILLS_DATA_URI}') center bottom / cover no-repeat;
  opacity: 0.78;
  pointer-events: none;
  z-index: 1;
}}

/* Editorial Typography */
.headline {{
  font-family: 'Satoshi', 'Inter', -apple-system, sans-serif;
  font-weight: 600;
  letter-spacing: -0.052em;
  line-height: 1.03;
  color: #112739;
}}
.headline em {{
  font-family: Georgia, 'Times New Roman', serif;
  font-style: italic;
  font-weight: 400;
  font-size: 1.06em;
  letter-spacing: -0.042em;
  color: #164e84;
}}
.subcopy {{
  color: #365066;
  letter-spacing: -0.015em;
  line-height: 1.48;
  font-weight: 450;
}}
.font-hand {{
  font-family: 'Caveat', cursive;
  font-weight: 600;
  color: #23476c;
}}
.font-mono {{
  font-family: 'JetBrains Mono', monospace;
}}

/* Brand lockup */
.brand-row {{
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: #112739;
}}
.brand-row svg {{
  display: block;
}}
.brand-name {{
  font-family: 'Satoshi', 'Inter', sans-serif;
  font-weight: 700;
  font-size: 23px;
  letter-spacing: -0.052em;
  color: #112739;
}}

/* Pills & Tags */
.pill {{
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 13px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: -0.012em;
  background: rgba(255, 255, 255, 0.88);
  border: 1px solid #d2e1ed;
  color: #1c3a54;
  box-shadow: 0 2px 8px rgba(17, 39, 57, 0.05);
}}
.pill-ink {{
  background: #122a3b;
  border-color: #122a3b;
  color: #ffffff;
  box-shadow: 0 4px 12px rgba(18, 42, 59, 0.16);
}}
.pill-paper {{
  background: #ffffff;
  border-color: #e2d6be;
  color: #3a4f63;
}}

/* Screenshot frames (clip rounded screenshot corners cleanly) */
.shot-card {{
  border-radius: 16px;
  border: 1px solid #cddce6;
  background: #ffffff;
  box-shadow:
    0 22px 54px -18px rgba(17, 45, 72, 0.20),
    0 6px 18px -4px rgba(17, 45, 72, 0.08);
  overflow: hidden;
}}
.shot-card img {{
  display: block;
  width: 100%;
  height: auto;
  transform: scale(1.005);
  transform-origin: center;
}}
.shot-card-warm {{
  border-radius: 16px;
  border: 1px solid #e2d6be;
  background: #ffffff;
  box-shadow:
    0 22px 48px -18px rgba(96, 67, 21, 0.14),
    0 6px 16px -4px rgba(96, 67, 21, 0.06);
  overflow: hidden;
}}
.shot-card-warm img {{
  display: block;
  width: 100%;
  height: auto;
  transform: scale(1.005);
}}

/* Subtle inner edge for light-timeline crispness */
.frame-ring {{
  position: absolute;
  inset: 0;
  border: 1px solid rgba(17, 39, 57, 0.08);
  pointer-events: none;
  z-index: 50;
}}

/* Step badges */
.step-row {{
  display: flex;
  align-items: flex-start;
  gap: 14px;
}}
.step-num {{
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: #eff7ff;
  border: 1px solid #cfe3f4;
  color: #164e84;
  font-weight: 700;
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  margin-top: 2px;
}}
"""


def wrap_html(body: str, extra_css: str = "") -> str:
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<link rel="preconnect" href="https://api.fontshare.com" />
<link href="https://api.fontshare.com/v2/css?f[]=satoshi@400,500,600,700&display=swap" rel="stylesheet" />
<style>{BASE_CSS}\n{extra_css}</style>
</head>
<body>{body}</body>
</html>"""


def brand_lockup(icon_px: int = 24, font_px: int = 23) -> str:
    return f"""<div class="brand-row">
      <div style="width:{icon_px}px;height:{icon_px}px;display:flex;align-items:center;justify-content:center;color:#112739;">{ICON_SVG}</div>
      <span class="brand-name" style="font-size:{font_px}px;">OneReply</span>
    </div>"""


def build_specs():
    demo = b64_shot("daylight-demo.png")
    demo_inserted = b64_shot("daylight-demo-inserted.png")
    demo_panel = b64_shot("daylight-demo-panel.png")
    inline_box = b64_shot("daylight-inline-box.png")
    voice_card = b64_shot("daylight-voice-card.png")
    vs_sheet = b64_shot("daylight-vs-sheet.png")
    thread_scene = b64_shot("daylight-thread-scene.png")
    cta_card = b64_shot("daylight-cta-card.png")

    specs = []

    # =========================================================================
    # A. WEBSITE OG IMAGES (1200x630)
    # =========================================================================

    # 1. Primary Website OG Image (1200x630) — Daylight Sky
    # Follows og-image skill: headline readable at 400px, bottom-left clear for X domain pill, crisp border on light/dark timelines
    specs.append({
        "out": EXPORTS_SOC / "og-image.png",
        "extra_outs": [
            EXPORTS_OG / "onereply-og-daylight.png",
            PUBLIC / "og-image.png",
        ],
        "w": 1200, "h": 630,
        "label": "Website OG Image — Daylight Sky (1200×630)",
        "group": "OG & Link Previews",
        "html": wrap_html(f"""
        <div class="canvas-sky-right" style="padding:52px 58px;display:grid;grid-template-columns:1.12fr 0.88fr;gap:36px;align-items:center;">
          <div class="frame-ring"></div>
          <div style="position:absolute;left:375px;top:36px;width:210px;opacity:0.88;pointer-events:none;z-index:1;">
            {PAPER_PLANE_SVG}
          </div>
          <div style="position:relative;z-index:2;display:flex;flex-direction:column;height:100%;justify-content:space-between;padding-bottom:34px;">
            <div>{brand_lockup(28, 27)}</div>
            <div>
              <h1 class="headline" style="font-size:74px;line-height:1.01;">
                Draft replies on {X_MARK_SVG}<br/>
                <em>in your voice.</em>
              </h1>
              <p class="subcopy" style="font-size:22px;margin-top:20px;max-width:540px;">
                Chrome extension that reads the thread and drafts replies you edit before posting.
              </p>
            </div>
            <!-- Keep bottom-left intentionally open for X's domain badge -->
            <div style="height:24px;"></div>
          </div>
          <div style="position:relative;z-index:2;display:flex;justify-content:flex-end;align-items:center;">
            <div class="shot-card" style="width:455px;border-radius:18px;box-shadow:0 28px 64px -18px rgba(17,45,72,0.26), 0 8px 20px -4px rgba(17,45,72,0.10);">
              <img src="{demo_panel}" />
            </div>
          </div>
        </div>
        """)
    })

    # 2. Alternate OG Image (1200x630) — Warm Editorial Paper
    specs.append({
        "out": EXPORTS_OG / "onereply-og-paper.png",
        "w": 1200, "h": 630,
        "label": "Website OG Image Alt — Warm Paper (1200×630)",
        "group": "OG & Link Previews",
        "html": wrap_html(f"""
        <div class="canvas-paper" style="padding:52px 58px;display:grid;grid-template-columns:1.1fr 0.9fr;gap:38px;align-items:center;">
          <div class="frame-ring"></div>
          <div style="position:relative;z-index:2;display:flex;flex-direction:column;height:100%;justify-content:space-between;padding-bottom:34px;">
            <div>{brand_lockup(28, 27)}</div>
            <div>
              <h1 class="headline" style="font-size:74px;line-height:1.01;">
                Draft replies on {X_MARK_SVG}<br/>
                <em>in your voice.</em>
              </h1>
              <p class="subcopy" style="font-size:22px;margin-top:20px;max-width:520px;">
                Drop in a rough take. Get a reply that sounds like you—right beside the post.
              </p>
            </div>
            <div style="height:24px;"></div>
          </div>
          <div style="position:relative;z-index:2;display:flex;justify-content:flex-end;align-items:center;">
            <div class="shot-card-warm" style="width:468px;border-radius:18px;">
              <img src="{cta_card}" />
            </div>
          </div>
        </div>
        """)
    })

    # =========================================================================
    # B. X PROFILE HEADER & SOCIAL LAUNCH BANNERS
    # =========================================================================

    # 3. X Profile Header (1500x500) — Following x-header skill safe zones!
    # Safe zone: text & logo kept between y=60..440 and x > 490 (clear of left third profile avatar)
    specs.append({
        "out": EXPORTS_SOC / "x-header.png",
        "w": 1500, "h": 500,
        "label": "X Profile Header (1500×500 — Safe Zone Ready)",
        "group": "Social & Launch",
        "html": wrap_html(f"""
        <div class="canvas-sky" style="padding:72px 68px 72px 470px;display:grid;grid-template-columns:1.08fr 0.92fr;gap:34px;align-items:center;">
          <div class="frame-ring"></div>
          <!-- Soft daylight mist behind center text for crisp readability over mountain horizon -->
          <div style="position:absolute;inset:0;background:radial-gradient(ellipse 48% 85% at 52% 56%, rgba(255,255,255,0.82) 0%, rgba(255,255,255,0.45) 55%, rgba(255,255,255,0) 85%);pointer-events:none;z-index:1;"></div>
          <!-- Decorative plane gliding across the upper-left open sky (above profile avatar) -->
          <div style="position:absolute;left:95px;top:64px;width:290px;opacity:0.92;pointer-events:none;z-index:2;">
            {PAPER_PLANE_SVG}
          </div>
          <div style="position:relative;z-index:3;display:flex;flex-direction:column;gap:16px;">
            <div>{brand_lockup(26, 25)}</div>
            <h1 class="headline" style="font-size:56px;line-height:1.03;">
              Draft replies on {X_MARK_SVG}<br/>
              <em>in your voice.</em>
            </h1>
            <p class="subcopy" style="font-size:18px;font-weight:500;color:#1c3a54;max-width:470px;">
              AI writing partner for X. You always decide what posts.
            </p>
          </div>
          <div style="position:relative;z-index:3;display:flex;justify-content:flex-end;">
            <div class="shot-card" style="width:420px;border-radius:16px;">
              <img src="{cta_card}" />
            </div>
          </div>
        </div>
        """)
    })

    # 4. X Launch Banner (1600x900)
    specs.append({
        "out": EXPORTS_SOC / "x-launch-banner.png",
        "w": 1600, "h": 900,
        "label": "X Launch Banner (1600×900)",
        "group": "Social & Launch",
        "html": wrap_html(f"""
        <div class="canvas-sky" style="padding:46px 72px 0;display:flex;flex-direction:column;align-items:center;">
          <div class="frame-ring"></div>
          <div style="position:absolute;left:36px;top:148px;width:225px;pointer-events:none;z-index:2;">
            {PAPER_PLANE_SVG}
          </div>
          <div style="position:relative;z-index:3;width:100%;display:flex;align-items:center;justify-content:space-between;margin-bottom:22px;">
            {brand_lockup(28, 26)}
            <div style="display:flex;gap:10px;">
              <span class="pill">{CHROME_ICON_SVG} Chrome Extension</span>
              <span class="pill pill-ink">{CHECK_ICON_SVG} You always hit Reply</span>
            </div>
          </div>
          <div style="position:relative;z-index:3;text-align:center;margin-bottom:30px;">
            <h1 class="headline" style="font-size:74px;">
              Draft replies on {X_MARK_SVG} <em>in your voice.</em>
            </h1>
            <p class="subcopy" style="font-size:22px;margin-top:14px;">
              Reads the thread beside X and turns your rough take into a reply worth sending.
            </p>
          </div>
          <div class="shot-card" style="position:relative;z-index:3;width:1160px;">
            <img src="{demo_inserted}" />
          </div>
        </div>
        """)
    })

    # 5. Product Hunt Gallery 1 — Hero Side Panel (1270x760)
    specs.append({
        "out": EXPORTS_SOC / "product-hunt-gallery-1.png",
        "w": 1270, "h": 760,
        "label": "Product Hunt Gallery 1 — Hero (1270×760)",
        "group": "Social & Launch",
        "html": wrap_html(f"""
        <div class="canvas-sky" style="padding:38px 56px 0;display:flex;flex-direction:column;align-items:center;">
          <div class="frame-ring"></div>
          <div style="position:absolute;left:22px;top:128px;width:182px;pointer-events:none;z-index:2;">
            {PAPER_PLANE_SVG}
          </div>
          <div style="position:relative;z-index:3;width:100%;display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;">
            {brand_lockup(24, 23)}
            <span class="pill pill-ink">{CHROME_ICON_SVG} Free on Chrome Web Store</span>
          </div>
          <div style="position:relative;z-index:3;text-align:center;margin-bottom:24px;">
            <h1 class="headline" style="font-size:60px;">
              Draft replies on {X_MARK_SVG} <em>in your voice.</em>
            </h1>
            <p class="subcopy" style="font-size:19px;margin-top:10px;">
              OneReply sits beside X, reads the thread, and drafts a reply you edit before posting.
            </p>
          </div>
          <div class="shot-card" style="position:relative;z-index:3;width:960px;">
            <img src="{demo}" />
          </div>
        </div>
        """)
    })

    # 6. Product Hunt Gallery 2 — Inline X Tools (1270x760)
    specs.append({
        "out": EXPORTS_SOC / "product-hunt-gallery-2.png",
        "w": 1270, "h": 760,
        "label": "Product Hunt Gallery 2 — Inline X Tools (1270×760)",
        "group": "Social & Launch",
        "html": wrap_html(f"""
        <div class="canvas-hills" style="padding:52px 62px;display:grid;grid-template-columns:0.95fr 1.05fr;gap:48px;align-items:center;">
          <div class="frame-ring"></div>
          <div style="position:relative;z-index:3;display:flex;flex-direction:column;gap:20px;">
            {brand_lockup(22, 21)}
            <h1 class="headline" style="font-size:58px;">
              Your writing partner,<br/><em>right on {X_MARK_SVG}.</em>
            </h1>
            <p class="subcopy" style="font-size:19px;">
              Already have a draft? Sharpen it straight inside X’s reply box—fix grammar, tighten wording, shift tone, or type a quick instruction.
            </p>
            <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:4px;">
              <span class="pill">Fix grammar</span>
              <span class="pill">Shorter</span>
              <span class="pill">Witty</span>
              <span class="pill">Bolder</span>
              <span class="pill pill-ink">Apply or Dismiss</span>
            </div>
          </div>
          <div style="position:relative;z-index:3;display:flex;justify-content:center;">
            <div class="shot-card" style="width:540px;">
              <img src="{inline_box}" />
            </div>
          </div>
        </div>
        """)
    })

    # 7. Product Hunt Gallery 3 — Why not ChatGPT? (1270x760)
    specs.append({
        "out": EXPORTS_SOC / "product-hunt-gallery-3.png",
        "w": 1270, "h": 760,
        "label": "Product Hunt Gallery 3 — vs ChatGPT (1270×760)",
        "group": "Social & Launch",
        "html": wrap_html(f"""
        <div class="canvas-sky-soft" style="padding:44px 58px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;">
          <div class="frame-ring"></div>
          <div style="position:relative;z-index:3;width:100%;display:flex;align-items:center;justify-content:space-between;">
            <div>
              <h1 class="headline" style="font-size:52px;">
                Why not just <em>use ChatGPT?</em>
              </h1>
              <p class="subcopy" style="font-size:18px;margin-top:8px;">
                Skip the “Spot on! Game-changer!” filler and five copy-paste steps.
              </p>
            </div>
            {brand_lockup(24, 22)}
          </div>
          <div class="shot-card" style="position:relative;z-index:3;width:1130px;margin-top:24px;">
            <img src="{vs_sheet}" />
          </div>
        </div>
        """)
    })

    # 8. Product Hunt Gallery 4 — Voice Studio (1270x760)
    specs.append({
        "out": EXPORTS_SOC / "product-hunt-gallery-4.png",
        "w": 1270, "h": 760,
        "label": "Product Hunt Gallery 4 — Voice Studio (1270×760)",
        "group": "Social & Launch",
        "html": wrap_html(f"""
        <div class="canvas-paper" style="padding:56px 64px;display:grid;grid-template-columns:1fr 1fr;gap:52px;align-items:center;">
          <div class="frame-ring"></div>
          <div style="position:relative;z-index:3;display:flex;flex-direction:column;gap:20px;">
            {brand_lockup(24, 22)}
            <span class="pill pill-paper" style="align-self:flex-start;">Voice Studio</span>
            <h1 class="headline" style="font-size:58px;">
              What makes it<br/><em>sound like you?</em>
            </h1>
            <p class="subcopy" style="font-size:19px;">
              Give Voice Studio examples of your writing. Review the style notes it creates, tweak anything that feels off, and save them for every draft.
            </p>
            <div style="border-left:2.5px solid #e5b13b;padding-left:16px;margin-top:4px;">
              <div style="font-size:13px;font-weight:600;color:#465d70;text-transform:uppercase;letter-spacing:0.04em;">Style rule saved once</div>
              <div class="font-hand" style="font-size:28px;line-height:1.15;margin-top:4px;">“Start with the answer. Keep it short.”</div>
            </div>
          </div>
          <div style="position:relative;z-index:3;display:flex;justify-content:center;">
            <div class="shot-card-warm" style="width:520px;">
              <img src="{voice_card}" />
            </div>
          </div>
        </div>
        """)
    })

    # 9. LinkedIn Launch Poster Square (1200x1200)
    specs.append({
        "out": EXPORTS_SOC / "linkedin-square.png",
        "w": 1200, "h": 1200,
        "label": "LinkedIn Square Poster (1200×1200)",
        "group": "Social & Launch",
        "html": wrap_html(f"""
        <div class="canvas-sky" style="padding:62px 64px 0;display:flex;flex-direction:column;align-items:center;">
          <div class="frame-ring"></div>
          <div style="position:absolute;left:50px;top:195px;width:230px;pointer-events:none;z-index:2;">
            {PAPER_PLANE_SVG}
          </div>
          <div style="position:relative;z-index:3;width:100%;display:flex;align-items:center;justify-content:space-between;margin-bottom:46px;">
            {brand_lockup(30, 28)}
            <span class="pill pill-ink">{CHROME_ICON_SVG} Chrome Extension</span>
          </div>
          <div style="position:relative;z-index:3;text-align:center;margin-bottom:44px;">
            <h1 class="headline" style="font-size:82px;line-height:1.01;">
              Draft replies on {X_MARK_SVG}<br/>
              <em>in your voice.</em>
            </h1>
            <p class="subcopy" style="font-size:24px;margin-top:22px;max-width:780px;">
              An AI writing partner right beside X. Reads the thread, shapes your rough take, and waits for you to hit Reply.
            </p>
          </div>
          <div class="shot-card" style="position:relative;z-index:3;width:1040px;">
            <img src="{demo_inserted}" />
          </div>
        </div>
        """)
    })

    # 10. LinkedIn Landscape Poster (1200x627)
    specs.append({
        "out": EXPORTS_SOC / "linkedin-landscape.png",
        "w": 1200, "h": 627,
        "label": "LinkedIn Landscape Poster (1200×627)",
        "group": "Social & Launch",
        "html": wrap_html(f"""
        <div class="canvas-sky-right" style="padding:46px 54px;display:grid;grid-template-columns:0.96fr 1.04fr;gap:38px;align-items:center;">
          <div class="frame-ring"></div>
          <div style="position:relative;z-index:3;display:flex;flex-direction:column;gap:18px;">
            {brand_lockup(25, 24)}
            <h1 class="headline" style="font-size:56px;line-height:1.03;">
              <span style="white-space:nowrap;">Better replies on {X_MARK_SVG}</span><br/>
              <em>still in your voice.</em>
            </h1>
            <p class="subcopy" style="font-size:19px;">
              Stay on X instead of copy-pasting threads into a chat tab. Free to start with 20 replies a day.
            </p>
            <div style="display:flex;gap:10px;margin-top:4px;">
              <span class="pill pill-ink">{CHROME_ICON_SVG} Add to Chrome</span>
              <span class="pill">onereply.cc.cd</span>
            </div>
          </div>
          <div style="position:relative;z-index:3;">
            <div class="shot-card" style="width:575px;">
              <img src="{demo_inserted}" />
            </div>
          </div>
        </div>
        """)
    })

    # 11. Feature Announcement Portrait (1080x1350 — Instagram / LinkedIn / X Portrait)
    specs.append({
        "out": EXPORTS_SOC / "feature-announcement.png",
        "w": 1080, "h": 1350,
        "label": "Feature Announcement Portrait (1080×1350)",
        "group": "Social & Launch",
        "html": wrap_html(f"""
        <div class="canvas-hills" style="padding:62px 64px 0;display:flex;flex-direction:column;align-items:center;">
          <div class="frame-ring"></div>
          <div style="position:relative;z-index:3;width:100%;display:flex;align-items:center;justify-content:space-between;margin-bottom:40px;">
            {brand_lockup(28, 26)}
            <span class="pill">Inline Composer Tools</span>
          </div>
          <div style="position:relative;z-index:3;text-align:center;margin-bottom:44px;">
            <h1 class="headline" style="font-size:74px;line-height:1.02;">
              Your writing partner,<br/>
              <em>right on {X_MARK_SVG}.</em>
            </h1>
            <p class="subcopy" style="font-size:23px;margin-top:20px;max-width:760px;">
              Fix grammar, tighten wording, shift the tone, or give a quick instruction without leaving the reply box.
            </p>
          </div>
          <div class="shot-card" style="position:relative;z-index:3;width:720px;">
            <img src="{inline_box}" />
          </div>
        </div>
        """)
    })

    # 12. Website / Deck Hero Graphic (1920x1080)
    specs.append({
        "out": EXPORTS_SOC / "website-hero.png",
        "w": 1920, "h": 1080,
        "label": "Full HD Hero Banner (1920×1080)",
        "group": "Social & Launch",
        "html": wrap_html(f"""
        <div class="canvas-sky" style="padding:58px 92px 0;display:flex;flex-direction:column;align-items:center;">
          <div class="frame-ring"></div>
          <div style="position:absolute;left:110px;top:185px;width:310px;pointer-events:none;z-index:2;">
            {PAPER_PLANE_SVG}
          </div>
          <div style="position:relative;z-index:3;width:100%;display:flex;align-items:center;justify-content:space-between;margin-bottom:32px;">
            {brand_lockup(32, 30)}
            <div style="display:flex;gap:12px;">
              <span class="pill">20 free replies daily</span>
              <span class="pill">Personal Voice Studio</span>
              <span class="pill pill-ink">{CHROME_ICON_SVG} Add to Chrome</span>
            </div>
          </div>
          <div style="position:relative;z-index:3;text-align:center;margin-bottom:38px;">
            <h1 class="headline" style="font-size:90px;">
              Draft replies on {X_MARK_SVG}<br/>
              <em>in your voice.</em>
            </h1>
            <p class="subcopy" style="font-size:25px;margin-top:18px;max-width:860px;">
              OneReply is an AI writing partner for X. Reads the thread and drafts a reply you edit before posting.
            </p>
          </div>
          <div class="shot-card" style="position:relative;z-index:3;width:1360px;border-bottom-left-radius:0;border-bottom-right-radius:0;border-bottom:0;">
            <img src="{demo}" />
          </div>
        </div>
        """)
    })

    # =========================================================================
    # C. CHROME WEB STORE ASSETS
    # =========================================================================

    # 13. Extension Icon 128x128 (Daylight Ink Badge)
    specs.append({
        "out": EXPORTS_CWS / "icon-128.png",
        "w": 128, "h": 128,
        "label": "CWS Extension Icon (128×128)",
        "group": "Chrome Web Store",
        "html": wrap_html(f"""
        <div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:transparent;">
          <div style="width:112px;height:112px;border-radius:26px;background:linear-gradient(155deg, #1b3d59 0%, #112739 68%, #0c1d2b 100%);border:2px solid #cfe3f4;box-shadow:inset 0 2px 0 rgba(255,255,255,0.22), 0 6px 16px rgba(17,39,57,0.28);display:flex;align-items:center;justify-content:center;color:#ffffff;">
            <div style="width:56px;height:56px;display:flex;align-items:center;justify-content:center;">{ICON_SVG}</div>
          </div>
        </div>
        """, extra_css="html, body { background: transparent !important; }"),
        "omit_bg": True,
    })

    # 14. CWS Screenshot 1: Hero (1280x800)
    specs.append({
        "out": EXPORTS_CWS / "screenshot-1-hero.png",
        "w": 1280, "h": 800,
        "label": "CWS Screenshot 1 — Hero (1280×800)",
        "group": "Chrome Web Store",
        "html": wrap_html(f"""
        <div class="canvas-sky" style="padding:40px 56px 0;display:flex;flex-direction:column;align-items:center;">
          <div class="frame-ring"></div>
          <div style="position:absolute;left:22px;top:134px;width:180px;pointer-events:none;z-index:2;">
            {PAPER_PLANE_SVG}
          </div>
          <div style="position:relative;z-index:3;width:100%;display:flex;align-items:center;justify-content:space-between;margin-bottom:18px;">
            {brand_lockup(24, 23)}
            <div style="display:flex;gap:10px;">
              <span class="pill">20 free replies/day</span>
              <span class="pill pill-ink">{CHECK_ICON_SVG} You hit Reply</span>
            </div>
          </div>
          <div style="position:relative;z-index:3;text-align:center;margin-bottom:26px;">
            <h1 class="headline" style="font-size:62px;">
              Draft replies on {X_MARK_SVG} <em>in your voice.</em>
            </h1>
            <p class="subcopy" style="font-size:19px;margin-top:10px;">
              Chrome side panel that reads the thread and drafts a reply you can edit before posting.
            </p>
          </div>
          <div class="shot-card" style="position:relative;z-index:3;width:980px;">
            <img src="{demo_inserted}" />
          </div>
        </div>
        """)
    })

    # 15. CWS Screenshot 2: From post to reply Workflow (1280x800)
    specs.append({
        "out": EXPORTS_CWS / "screenshot-2-workflow.png",
        "w": 1280, "h": 800,
        "label": "CWS Screenshot 2 — Core Workflow (1280×800)",
        "group": "Chrome Web Store",
        "html": wrap_html(f"""
        <div class="canvas-hills" style="padding:56px 66px;display:grid;grid-template-columns:1.02fr 0.98fr;gap:54px;align-items:center;">
          <div class="frame-ring"></div>
          <div style="position:relative;z-index:3;display:flex;flex-direction:column;gap:22px;">
            {brand_lockup(22, 21)}
            <h1 class="headline" style="font-size:58px;">
              From post <em>to reply.</em>
            </h1>
            <p class="subcopy" style="font-size:18px;">
              Stay on X instead of switching tabs, copying a thread, and explaining it to a chatbot.
            </p>
            <div style="display:flex;flex-direction:column;gap:18px;margin-top:6px;">
              <div class="step-row">
                <span class="step-num">1</span>
                <div>
                  <div style="font-size:17px;font-weight:700;letter-spacing:-0.02em;">Open a post on X</div>
                  <div class="subcopy" style="font-size:14.5px;margin-top:3px;">Click the OneReply icon next to Share. The side panel opens with the full thread in view.</div>
                </div>
              </div>
              <div class="step-row">
                <span class="step-num">2</span>
                <div>
                  <div style="font-size:17px;font-weight:700;letter-spacing:-0.02em;">Add your take</div>
                  <div class="subcopy" style="font-size:14.5px;margin-top:3px;">A few rough words are enough—or leave it blank for a fresh suggestion.</div>
                </div>
              </div>
              <div class="step-row">
                <span class="step-num">3</span>
                <div>
                  <div style="font-size:17px;font-weight:700;letter-spacing:-0.02em;">Review it on X</div>
                  <div class="subcopy" style="font-size:14.5px;margin-top:3px;">Insert straight into X’s reply box. Nothing posts until you click Reply.</div>
                </div>
              </div>
            </div>
          </div>
          <div style="position:relative;z-index:3;display:flex;justify-content:center;">
            <div class="shot-card" style="width:520px;border-radius:20px;">
              <img src="{thread_scene}" />
            </div>
          </div>
        </div>
        """)
    })

    # 16. CWS Screenshot 3: Voice Studio Personalization (1280x800)
    specs.append({
        "out": EXPORTS_CWS / "screenshot-3-personalization.png",
        "w": 1280, "h": 800,
        "label": "CWS Screenshot 3 — Voice Studio (1280×800)",
        "group": "Chrome Web Store",
        "html": wrap_html(f"""
        <div class="canvas-paper" style="padding:56px 66px;display:grid;grid-template-columns:0.98fr 1.02fr;gap:54px;align-items:center;">
          <div class="frame-ring"></div>
          <div style="position:relative;z-index:3;display:flex;justify-content:center;">
            <div class="shot-card-warm" style="width:520px;border-radius:18px;">
              <img src="{voice_card}" />
            </div>
          </div>
          <div style="position:relative;z-index:3;display:flex;flex-direction:column;gap:20px;">
            <span class="pill pill-paper" style="align-self:flex-start;">Voice Studio</span>
            <h1 class="headline" style="font-size:58px;">
              What makes it<br/><em>sound like you?</em>
            </h1>
            <p class="subcopy" style="font-size:19px;">
              Give Voice Studio examples of your real posts. Review the style notes it extracts, tweak anything that feels off, and apply them automatically on every draft.
            </p>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:6px;">
              <div style="padding:14px 16px;border-radius:12px;background:#ffffff;border:1px solid #e7decb;">
                <div style="font-size:12px;font-weight:600;color:#465d70;text-transform:uppercase;letter-spacing:0.04em;">Direct</div>
                <div style="font-size:15px;font-weight:600;margin-top:4px;color:#112739;">Start with the answer. Keep it short.</div>
              </div>
              <div style="padding:14px 16px;border-radius:12px;background:#ffffff;border:1px solid #e7decb;">
                <div style="font-size:12px;font-weight:600;color:#465d70;text-transform:uppercase;letter-spacing:0.04em;">Casual</div>
                <div style="font-size:15px;font-weight:600;margin-top:4px;color:#112739;">Lowercase, like texting a friend.</div>
              </div>
            </div>
          </div>
        </div>
        """)
    })

    # 17. CWS Screenshot 4: Authentic vs ChatGPT (1280x800)
    specs.append({
        "out": EXPORTS_CWS / "screenshot-4-authentic.png",
        "w": 1280, "h": 800,
        "label": "CWS Screenshot 4 — Why not ChatGPT (1280×800)",
        "group": "Chrome Web Store",
        "html": wrap_html(f"""
        <div class="canvas-sky-soft" style="padding:42px 60px 36px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;">
          <div class="frame-ring"></div>
          <div style="position:relative;z-index:3;width:100%;display:flex;align-items:flex-end;justify-content:space-between;">
            <div>
              <h1 class="headline" style="font-size:56px;">
                Why not just <em>use ChatGPT?</em>
              </h1>
              <p class="subcopy" style="font-size:19px;margin-top:8px;">
                A general chat tab can’t see the thread and fills replies with empty praise.
              </p>
            </div>
            {brand_lockup(24, 22)}
          </div>
          <div class="shot-card" style="position:relative;z-index:3;width:1150px;margin-top:18px;">
            <img src="{vs_sheet}" />
          </div>
          <div style="position:relative;z-index:3;width:1150px;display:grid;grid-template-columns:repeat(3,1fr);gap:24px;margin-top:16px;padding:14px 22px;border-radius:14px;background:rgba(255,255,255,0.92);border:1px solid #d5e2ed;box-shadow:0 8px 24px -10px rgba(17,45,72,0.14);">
            <div><strong style="font-size:15px;color:#112739;">Stays in the thread</strong><div class="subcopy" style="font-size:13.5px;margin-top:2px;">Reads post, quote, and nearby replies.</div></div>
            <div><strong style="font-size:15px;color:#112739;">Starts from your take</strong><div class="subcopy" style="font-size:13.5px;margin-top:2px;">Never invents fake stories or buzzwords.</div></div>
            <div><strong style="font-size:15px;color:#112739;">Keeps your voice</strong><div class="subcopy" style="font-size:13.5px;margin-top:2px;">Applies your Voice Studio notes every time.</div></div>
          </div>
        </div>
        """)
    })

    # 18. CWS Screenshot 5: Inline X Composer Tools (1280x800)
    specs.append({
        "out": EXPORTS_CWS / "screenshot-5-experience.png",
        "w": 1280, "h": 800,
        "label": "CWS Screenshot 5 — Inline X Tools (1280×800)",
        "group": "Chrome Web Store",
        "html": wrap_html(f"""
        <div class="canvas-hills" style="padding:52px 62px;display:grid;grid-template-columns:0.95fr 1.05fr;gap:48px;align-items:center;">
          <div class="frame-ring"></div>
          <div style="position:relative;z-index:3;display:flex;flex-direction:column;gap:20px;">
            {brand_lockup(24, 22)}
            <h1 class="headline" style="font-size:58px;">
              Your writing partner,<br/><em>right on {X_MARK_SVG}.</em>
            </h1>
            <p class="subcopy" style="font-size:19px;">
              Write your rough draft straight into X’s composer and sharpen it in one click—grammar, brevity, tone, or a custom instruction.
            </p>
            <div style="display:flex;flex-direction:column;gap:10px;padding-top:10px;border-top:1px solid #dce5ec;">
              <div style="display:flex;align-items:center;gap:8px;font-size:15px;font-weight:600;color:#112739;">
                <span style="color:#1657a5;">{CHECK_ICON_SVG}</span> Preview before replacing—Apply or Dismiss
              </div>
              <div style="display:flex;align-items:center;gap:8px;font-size:15px;font-weight:600;color:#112739;">
                <span style="color:#1657a5;">{CHECK_ICON_SVG}</span> Works for both replies and new posts
              </div>
            </div>
          </div>
          <div style="position:relative;z-index:3;display:flex;justify-content:center;">
            <div class="shot-card" style="width:550px;">
              <img src="{inline_box}" />
            </div>
          </div>
        </div>
        """)
    })

    # 19. Small Promo Tile 1 (440x280) — Daylight Sky Minimal
    specs.append({
        "out": EXPORTS_CWS / "promo-small-1.png",
        "w": 440, "h": 280,
        "label": "Small Promo Tile 1 — Daylight Sky (440×280)",
        "group": "Chrome Web Store",
        "html": wrap_html(f"""
        <div class="canvas-sky" style="padding:26px 28px;display:flex;flex-direction:column;justify-content:space-between;">
          <div class="frame-ring"></div>
          <div style="position:absolute;right:-16px;top:14px;width:155px;opacity:0.88;pointer-events:none;z-index:2;">
            {PAPER_PLANE_SVG}
          </div>
          <div style="position:relative;z-index:3;">
            {brand_lockup(20, 19)}
          </div>
          <div style="position:relative;z-index:3;">
            <div class="headline" style="font-size:36px;line-height:1.04;">
              Draft replies on {X_MARK_SVG}<br/>
              <em>in your voice.</em>
            </div>
            <div style="margin-top:12px;display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;background:rgba(255,255,255,0.9);border:1px solid #d2e1ed;font-size:11.5px;font-weight:600;color:#112739;">
              Chrome side panel · You hit Reply
            </div>
          </div>
        </div>
        """)
    })

    # 20. Small Promo Tile 2 (440x280) — Side Panel Peek
    specs.append({
        "out": EXPORTS_CWS / "promo-small-2.png",
        "w": 440, "h": 280,
        "label": "Small Promo Tile 2 — Side Panel Peek (440×280)",
        "group": "Chrome Web Store",
        "html": wrap_html(f"""
        <div class="canvas-sky-right" style="padding:22px 0 0 24px;display:grid;grid-template-columns:1.05fr 0.95fr;gap:10px;align-items:center;">
          <div class="frame-ring"></div>
          <div style="position:relative;z-index:3;display:flex;flex-direction:column;gap:12px;padding-bottom:22px;">
            {brand_lockup(18, 17)}
            <div class="headline" style="font-size:30px;line-height:1.05;">
              Replies that <em>sound like you.</em>
            </div>
            <div class="subcopy" style="font-size:12.5px;font-weight:600;">
              20 free replies daily
            </div>
          </div>
          <div class="shot-card" style="position:relative;z-index:3;width:218px;margin-right:-14px;margin-top:6px;border-radius:14px;">
            <img src="{demo_panel}" />
          </div>
        </div>
        """)
    })

    # 21. Small Promo Tile 3 (440x280) — Warm Paper Rough Take
    specs.append({
        "out": EXPORTS_CWS / "promo-small-3.png",
        "w": 440, "h": 280,
        "label": "Small Promo Tile 3 — Rough Take (440×280)",
        "group": "Chrome Web Store",
        "html": wrap_html(f"""
        <div class="canvas-paper" style="padding:24px 26px;display:flex;flex-direction:column;justify-content:space-between;">
          <div class="frame-ring"></div>
          <div style="position:relative;z-index:3;display:flex;align-items:center;justify-content:space-between;">
            {brand_lockup(18, 17)}
            <span style="font-size:11px;font-weight:600;color:#164e84;">For {X_MARK_SVG}</span>
          </div>
          <div style="position:relative;z-index:3;padding:12px 14px;border-radius:12px;background:#ffffff;border:1px solid #e7decb;">
            <div style="border-left:2.5px solid #e5b13b;padding-left:11px;">
              <div style="font-size:11px;font-weight:600;color:#465d70;">Your rough take</div>
              <div class="font-hand" style="font-size:22px;line-height:1.15;margin-top:2px;">“skip the team name until first invite”</div>
            </div>
          </div>
          <div class="headline" style="position:relative;z-index:3;font-size:23px;line-height:1.12;">
            One click into <em>your reply box.</em>
          </div>
        </div>
        """)
    })

    # 22. Marquee Promotional Banner 1 (1400x560) — Daylight Hero
    specs.append({
        "out": EXPORTS_CWS / "marquee-1.png",
        "w": 1400, "h": 560,
        "label": "Marquee Banner 1 — Daylight Hero (1400×560)",
        "group": "Chrome Web Store",
        "html": wrap_html(f"""
        <div class="canvas-sky-right" style="padding:46px 58px;display:grid;grid-template-columns:0.86fr 1.14fr;gap:42px;align-items:center;">
          <div class="frame-ring"></div>
          <div style="position:absolute;left:360px;top:24px;width:190px;opacity:0.86;pointer-events:none;z-index:2;">
            {PAPER_PLANE_SVG}
          </div>
          <div style="position:relative;z-index:3;display:flex;flex-direction:column;gap:18px;">
            {brand_lockup(26, 25)}
            <h1 class="headline" style="font-size:58px;line-height:1.02;">
              Draft replies on {X_MARK_SVG}<br/>
              <em>in your voice.</em>
            </h1>
            <p class="subcopy" style="font-size:18.5px;max-width:470px;">
              Reads the open thread right beside X and drafts a reply you can edit before posting.
            </p>
            <div style="display:flex;gap:10px;margin-top:4px;">
              <span class="pill pill-ink">{CHROME_ICON_SVG} Add to Chrome</span>
              <span class="pill">20 free replies/day</span>
            </div>
          </div>
          <div class="shot-card" style="position:relative;z-index:3;width:725px;margin-bottom:-62px;">
            <img src="{demo_inserted}" />
          </div>
        </div>
        """)
    })

    # 23. Marquee Promotional Banner 2 (1400x560) — Inline + Voice Studio Dual Showcase
    specs.append({
        "out": EXPORTS_CWS / "marquee-2.png",
        "w": 1400, "h": 560,
        "label": "Marquee Banner 2 — Inline & Voice Studio (1400×560)",
        "group": "Chrome Web Store",
        "html": wrap_html(f"""
        <div class="canvas-paper" style="padding:46px 58px;display:grid;grid-template-columns:0.84fr 1.16fr;gap:38px;align-items:center;">
          <div class="frame-ring"></div>
          <div style="position:relative;z-index:3;display:flex;flex-direction:column;gap:18px;">
            <span class="pill pill-paper" style="align-self:flex-start;">Voice Studio + Inline Tools</span>
            <h1 class="headline" style="font-size:54px;line-height:1.03;">
              Write faster on {X_MARK_SVG}<br/>
              <em>without sounding like AI.</em>
            </h1>
            <p class="subcopy" style="font-size:18px;max-width:450px;">
              Save your style rules once and sharpen drafts right inside X’s reply box.
            </p>
            <div style="margin-top:4px;">{brand_lockup(24, 22)}</div>
          </div>
          <div style="position:relative;z-index:3;display:flex;gap:20px;justify-content:flex-end;align-items:flex-start;margin-bottom:-120px;">
            <div class="shot-card" style="width:365px;"><img src="{inline_box}" /></div>
            <div class="shot-card-warm" style="width:365px;margin-top:34px;"><img src="{voice_card}" /></div>
          </div>
        </div>
        """)
    })

    return specs


def main():
    specs = build_specs()
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for item in specs:
            page = browser.new_page(
                viewport={"width": item["w"], "height": item["h"]},
                device_scale_factor=2,
            )
            tpl_path = TEMPLATES / (item["out"].stem + ".html")
            tpl_path.write_text(item["html"])
            page.goto(tpl_path.as_uri(), wait_until="load")
            page.evaluate("() => document.fonts.ready")
            page.wait_for_timeout(700)
            tmp_path = item["out"].with_suffix(".2x.png")
            page.screenshot(
                path=str(tmp_path),
                omit_background=bool(item.get("omit_bg", False)),
            )
            page.close()
            with Image.open(tmp_path) as im:
                im_1x = im.resize((item["w"], item["h"]), Image.Resampling.LANCZOS)
                im_1x.save(item["out"], format="PNG", compress_level=6)
            tmp_path.unlink(missing_ok=True)
            for extra in item.get("extra_outs", []):
                extra.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(item["out"], extra)
        browser.close()

    # Build Daylight Preview Gallery
    cards = []
    for item in specs:
        rel = item["out"].relative_to(MKT)
        cards.append(f"""
        <article class="card" data-group="{item['group']}">
          <div class="meta">
            <span class="title">{item['label']}</span>
            <span class="badge">{item['group']}</span>
          </div>
          <a class="thumb" href="../{rel}" target="_blank" rel="noopener">
            <img src="../{rel}" alt="{item['label']}" loading="lazy" />
          </a>
          <div class="foot">
            <code>marketing/{rel}</code>
            <span>{item['w']} × {item['h']}px</span>
          </div>
        </article>
        """)

    gallery_html = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>OneReply Daylight — Marketing Asset Gallery</title>
<link href="https://api.fontshare.com/v2/css?f[]=satoshi@400,500,600,700&display=swap" rel="stylesheet" />
<style>
  * {{ box-sizing: border-box; }}
  body {{
    background: #f6f9fc;
    color: #112739;
    font-family: 'Satoshi', -apple-system, sans-serif;
    padding: 40px 36px 80px;
    margin: 0;
  }}
  header {{
    max-width: 1440px;
    margin: 0 auto 32px;
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: 20px;
    padding-bottom: 24px;
    border-bottom: 1px solid #dce5ec;
  }}
  h1 {{
    font-size: 36px;
    letter-spacing: -0.045em;
    margin: 0 0 6px;
  }}
  h1 em {{
    font-family: Georgia, serif;
    font-style: italic;
    font-weight: 400;
    color: #164e84;
  }}
  p.sub {{
    color: #465d70;
    margin: 0;
    font-size: 15px;
  }}
  .filters {{
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }}
  .filters button {{
    border: 1px solid #cbd8e4;
    background: #ffffff;
    color: #112739;
    border-radius: 999px;
    padding: 8px 16px;
    font: 600 13px/1 'Satoshi', sans-serif;
    cursor: pointer;
  }}
  .filters button.active {{
    background: #122a3b;
    border-color: #122a3b;
    color: #ffffff;
  }}
  .grid {{
    max-width: 1440px;
    margin: 0 auto;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(440px, 1fr));
    gap: 24px;
  }}
  .card {{
    background: #ffffff;
    border: 1px solid #dce5ec;
    border-radius: 16px;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    box-shadow: 0 4px 16px rgba(17, 39, 57, 0.04);
  }}
  .card.hidden {{ display: none; }}
  .meta {{
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
  }}
  .title {{ font-size: 14px; font-weight: 600; }}
  .badge {{
    font-size: 11px;
    font-weight: 600;
    color: #164e84;
    background: #eff7ff;
    border: 1px solid #d0e4f5;
    padding: 3px 9px;
    border-radius: 999px;
    white-space: nowrap;
  }}
  .thumb {{
    display: block;
    background: #f0f5fa;
    border-radius: 10px;
    overflow: hidden;
    border: 1px solid #e2eaf1;
  }}
  .thumb img {{
    width: 100%;
    height: auto;
    display: block;
  }}
  .foot {{
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 12px;
    color: #6b8194;
  }}
  code {{
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11.5px;
  }}
</style>
</head>
<body>
  <header>
    <div>
      <h1>OneReply <em>Daylight</em> — Marketing Kit</h1>
      <p class="sub">{len(specs)} assets rendered at 2× DPI from the live Daylight UI &amp; design tokens.</p>
    </div>
    <div class="filters" id="filters">
      <button class="active" data-filter="all">All ({len(specs)})</button>
      <button data-filter="OG &amp; Link Previews">OG &amp; Link Previews</button>
      <button data-filter="Social &amp; Launch">Social &amp; Launch</button>
      <button data-filter="Chrome Web Store">Chrome Web Store</button>
    </div>
  </header>
  <main class="grid" id="grid">{''.join(cards)}</main>
  <script>
    const btns = document.querySelectorAll('#filters button');
    const cards = document.querySelectorAll('.card');
    btns.forEach(btn => btn.addEventListener('click', () => {{
      btns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const f = btn.dataset.filter;
      cards.forEach(c => c.classList.toggle('hidden', f !== 'all' && c.dataset.group !== f));
    }}));
  </script>
</body>
</html>"""
    (PREVIEW / "index.html").write_text(gallery_html)
    print(f"Exported {len(specs)} Daylight marketing assets + preview/index.html + apps/web/public/og-image.png")


if __name__ == "__main__":
    main()
