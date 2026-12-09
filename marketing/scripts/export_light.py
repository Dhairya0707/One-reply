import base64
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
MKT = ROOT / "marketing"
SHOTS = MKT / "screenshots"
EXPORTS_CWS = MKT / "exports" / "light" / "chrome-store"
EXPORTS_SOC = MKT / "exports" / "light" / "social"
TEMPLATES = MKT / "templates" / "light"
PREVIEW = MKT / "preview"

for d in (EXPORTS_CWS, EXPORTS_SOC, TEMPLATES, PREVIEW):
    d.mkdir(parents=True, exist_ok=True)

ICON_SVG = (MKT / "brand" / "logos" / "icon.svg").read_text()

# Giant subtle quote watermark (just the two quote marks from icon.svg)
WATERMARK_QUOTES = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60" fill="currentColor">
  <path d="M 33.5 0 C 15 0 0 13 0 29 L 0 56 L 34 56 L 34 29 L 19 29 C 19 20 25 10 33.5 0 Z" />
  <path d="M 81.5 0 C 63 0 48 13 48 29 L 48 56 L 82 56 L 82 29 L 67 29 C 67 20 73 10 81.5 0 Z" />
</svg>"""

def b64_img(name: str) -> str:
    data = (SHOTS / name).read_bytes()
    return f"data:image/png;base64,{base64.b64encode(data).decode('ascii')}"

def b64_font(rel_path: str) -> str:
    data = (ROOT / "apps" / "web" / "src" / "app" / "fonts" / rel_path).read_bytes()
    return f"data:font/ttf;base64,{base64.b64encode(data).decode('ascii')}"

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
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
html, body {{
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #fafafc;
  color: #111827;
  font-family: 'Satoshi', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  -webkit-font-smoothing: antialiased;
}}
.canvas {{
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background:
    radial-gradient(circle at 86% 88%, rgba(165, 180, 252, 0.36) 0%, rgba(224, 226, 255, 0.42) 34%, rgba(250, 250, 252, 0) 68%),
    radial-gradient(circle at 12% 10%, rgba(224, 231, 255, 0.45) 0%, rgba(250, 250, 252, 0) 52%),
    #fafafc;
}}
.watermark {{
  position: absolute;
  left: -18px;
  bottom: -24px;
  width: 240px;
  color: rgba(129, 140, 248, 0.22);
  pointer-events: none;
  z-index: 1;
}}
.font-display {{
  font-family: 'Cabinet Grotesk', 'Satoshi', -apple-system, sans-serif;
  letter-spacing: -0.03em;
  line-height: 1.03;
  color: #0f172a;
}}
.font-mono {{ font-family: 'JetBrains Mono', monospace; }}
.font-hand {{ font-family: 'Caveat', cursive; }}
.brand-row {{
  display: inline-flex;
  align-items: center;
  gap: 10px;
}}
.brand-badge {{
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: #ffffff;
  border: 1px solid rgba(15, 23, 42, 0.10);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #0f172a;
  box-shadow: 0 4px 14px rgba(15, 23, 42, 0.08);
}}
.brand-badge svg {{ width: 18px; height: 18px; }}
.brand-name {{
  font-family: 'Cabinet Grotesk', 'Satoshi', sans-serif;
  font-weight: 700;
  font-size: 20px;
  letter-spacing: -0.02em;
  color: #0f172a;
}}
.pill {{
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 12px;
  border-radius: 999px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 11.5px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  border: 1px solid rgba(99, 102, 241, 0.20);
  background: rgba(129, 140, 248, 0.14);
  color: #4f46e5;
}}
.pill-good {{
  border-color: rgba(16, 185, 129, 0.28);
  background: rgba(16, 185, 129, 0.10);
  color: #047857;
}}
.dot-good {{
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: #10b981;
}}
.dot-accent {{
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: #6366f1;
}}
.accent {{ color: #4f46e5; }}
.muted {{ color: rgba(15, 23, 42, 0.64); }}
.shot-frame {{
  border-radius: 18px;
  border: 1px solid rgba(15, 23, 42, 0.10);
  background: #ffffff;
  box-shadow:
    0 24px 60px -16px rgba(30, 41, 59, 0.16),
    0 4px 16px -4px rgba(30, 41, 59, 0.06);
  overflow: hidden;
}}
.shot-frame img {{
  display: block;
  width: 100%;
  height: auto;
  image-rendering: -webkit-optimize-contrast;
}}
"""

def wrap_html(body: str) -> str:
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<link rel="preconnect" href="https://api.fontshare.com" />
<link href="https://api.fontshare.com/v2/css?f[]=satoshi@400,500,700&f[]=cabinet-grotesk@600,700,800&display=swap" rel="stylesheet" />
<style>{BASE_CSS}</style>
</head>
<body>{body}</body>
</html>"""

def build_specs():
    demo_studio = b64_img("demo-studio-light.png")
    sidepanel_twin = b64_img("sidepanel-twin-light.png")
    sidepanel_adjust = b64_img("sidepanel-adjust-light.png")
    why_onereply = b64_img("why-onereply-light.png")
    features_bento = b64_img("features-bento-light.png")

    specs = []

    # 1. Extension Icon 128x128 (Light edition)
    specs.append({
        "out": EXPORTS_CWS / "icon-128.png",
        "w": 128, "h": 128, "label": "Light CWS Extension Icon (128x128)", "group": "Light · Chrome Web Store",
        "html": wrap_html(f"""
        <div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:#fafafc;">
          <div style="width:112px;height:112px;border-radius:28px;background:radial-gradient(circle at 82% 84%, #ddd9ff 0%, #f4f3ff 45%, #ffffff 100%);border:2px solid rgba(79,70,229,0.22);box-shadow:0 8px 20px rgba(30,41,59,0.12);display:flex;align-items:center;justify-content:center;color:#0f172a;">
            <div style="width:58px;height:58px;display:flex;align-items:center;justify-content:center;">{ICON_SVG}</div>
          </div>
        </div>
        """)
    })

    # 2. CWS Screenshot 1: Hero (1280x800)
    specs.append({
        "out": EXPORTS_CWS / "screenshot-1-hero.png",
        "w": 1280, "h": 800, "label": "Light CWS Screenshot 1 — Hero (1280x800)", "group": "Light · Chrome Web Store",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:44px 54px 0;display:flex;flex-direction:column;align-items:center;">
          <div class="watermark">{WATERMARK_QUOTES}</div>
          <div style="position:relative;z-index:2;width:100%;display:flex;align-items:center;justify-content:space-between;margin-bottom:22px;">
            <div class="brand-row"><div class="brand-badge">{ICON_SVG}</div><span class="brand-name">OneReply</span></div>
            <div style="display:flex;gap:10px;">
              <span class="pill pill-good"><span class="dot-good"></span>No auto-posting</span>
              <span class="pill">Replies for X</span>
            </div>
          </div>
          <div style="position:relative;z-index:2;text-align:center;margin-bottom:26px;">
            <h1 class="font-display" style="font-size:52px;font-weight:800;">
              Thoughtful replies. <span class="accent">In your voice.</span>
            </h1>
            <p class="muted" style="font-size:19px;margin-top:10px;">Draft and refine replies right beside the conversation on X.</p>
          </div>
          <div class="shot-frame" style="position:relative;z-index:2;width:1040px;border-bottom-left-radius:0;border-bottom-right-radius:0;">
            <img src="{demo_studio}" style="margin-top:-2px;" />
          </div>
        </div>
        """)
    })

    # 3. CWS Screenshot 2: Core Workflow (1280x800)
    specs.append({
        "out": EXPORTS_CWS / "screenshot-2-workflow.png",
        "w": 1280, "h": 800, "label": "Light CWS Screenshot 2 — Core Workflow (1280x800)", "group": "Light · Chrome Web Store",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:52px 64px;display:grid;grid-template-columns:1.1fr 0.9fr;gap:48px;align-items:center;">
          <div class="watermark">{WATERMARK_QUOTES}</div>
          <div style="position:relative;z-index:2;display:flex;flex-direction:column;gap:22px;">
            <div class="brand-row"><div class="brand-badge">{ICON_SVG}</div><span class="brand-name">OneReply</span></div>
            <span class="pill" style="align-self:flex-start;">Replies for X</span>
            <h1 class="font-display" style="font-size:50px;font-weight:800;">
              Right beside your feed.<br/><span class="accent">Zero tab switching.</span>
            </h1>
            <p class="muted" style="font-size:18px;line-height:1.5;max-width:480px;">
              Open any post on X, add a quick rough note or leave it blank, and insert a draft straight into the reply box.
            </p>
            <div style="display:flex;flex-direction:column;gap:12px;margin-top:6px;">
              <div style="display:flex;align-items:center;gap:14px;padding:14px 18px;border-radius:14px;background:#ffffff;border:1px solid rgba(15,23,42,0.08);box-shadow:0 2px 8px rgba(15,23,42,0.04);">
                <span class="font-mono accent" style="font-size:13px;font-weight:600;">01</span>
                <span style="font-size:15.5px;font-weight:500;">Reads the open post, quoted tweet &amp; nearby replies</span>
              </div>
              <div style="display:flex;align-items:center;gap:14px;padding:14px 18px;border-radius:14px;background:#ffffff;border:1px solid rgba(15,23,42,0.08);box-shadow:0 2px 8px rgba(15,23,42,0.04);">
                <span class="font-mono accent" style="font-size:13px;font-weight:600;">02</span>
                <span style="font-size:15.5px;font-weight:500;">Turns your rough note into a natural reply</span>
              </div>
              <div style="display:flex;align-items:center;gap:14px;padding:14px 18px;border-radius:14px;background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.24);">
                <span class="font-mono" style="font-size:13px;font-weight:600;color:#047857;">03</span>
                <span style="font-size:15.5px;font-weight:500;color:#065f46;">One-click Insert into reply — you always hit send</span>
              </div>
            </div>
          </div>
          <div style="position:relative;z-index:2;display:flex;justify-content:center;">
            <div class="shot-frame" style="width:410px;border-radius:22px;">
              <img src="{sidepanel_twin}" />
            </div>
          </div>
        </div>
        """)
    })

    # 4. CWS Screenshot 3: Voice & Tone Controls (1280x800)
    specs.append({
        "out": EXPORTS_CWS / "screenshot-3-personalization.png",
        "w": 1280, "h": 800, "label": "Light CWS Screenshot 3 — Voice & Tone (1280x800)", "group": "Light · Chrome Web Store",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:52px 64px;display:grid;grid-template-columns:0.9fr 1.1fr;gap:48px;align-items:center;">
          <div class="watermark">{WATERMARK_QUOTES}</div>
          <div style="position:relative;z-index:2;display:flex;justify-content:center;">
            <div class="shot-frame" style="width:410px;border-radius:22px;">
              <img src="{sidepanel_adjust}" />
            </div>
          </div>
          <div style="position:relative;z-index:2;display:flex;flex-direction:column;gap:22px;">
            <span class="pill" style="align-self:flex-start;">Voice &amp; Tone Controls</span>
            <h1 class="font-display" style="font-size:50px;font-weight:800;">
              Your voice, your tone.<br/><span class="accent">Tuned in one click.</span>
            </h1>
            <p class="muted" style="font-size:18px;line-height:1.5;">
              Dial in style, length, tone, and reply approach—or refine any draft with quick chips like Shorter, More direct, and Humanize.
            </p>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:6px;">
              <div style="padding:14px 16px;border-radius:14px;background:#ffffff;border:1px solid rgba(15,23,42,0.08);">
                <div class="font-mono muted" style="font-size:11px;text-transform:uppercase;">Style</div>
                <div style="font-size:15px;font-weight:600;margin-top:4px;">Plain · Sharp · Expert</div>
              </div>
              <div style="padding:14px 16px;border-radius:14px;background:#ffffff;border:1px solid rgba(15,23,42,0.08);">
                <div class="font-mono muted" style="font-size:11px;text-transform:uppercase;">Length</div>
                <div style="font-size:15px;font-weight:600;margin-top:4px;">Short · Medium · Long</div>
              </div>
              <div style="padding:14px 16px;border-radius:14px;background:#ffffff;border:1px solid rgba(15,23,42,0.08);">
                <div class="font-mono muted" style="font-size:11px;text-transform:uppercase;">Tone</div>
                <div style="font-size:15px;font-weight:600;margin-top:4px;">Casual · Warm · Witty · Direct</div>
              </div>
              <div style="padding:14px 16px;border-radius:14px;background:#ffffff;border:1px solid rgba(15,23,42,0.08);">
                <div class="font-mono muted" style="font-size:11px;text-transform:uppercase;">Approach</div>
                <div style="font-size:15px;font-weight:600;margin-top:4px;">Match · Agree · Ask · Contrarian</div>
              </div>
            </div>
          </div>
        </div>
        """)
    })

    # 5. CWS Screenshot 4: Authentic vs Generic AI (1280x800)
    specs.append({
        "out": EXPORTS_CWS / "screenshot-4-authentic.png",
        "w": 1280, "h": 800, "label": "Light CWS Screenshot 4 — Authentic Replies (1280x800)", "group": "Light · Chrome Web Store",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:38px 54px 0;display:flex;flex-direction:column;align-items:center;">
          <div class="watermark">{WATERMARK_QUOTES}</div>
          <div style="position:relative;z-index:2;text-align:center;margin-bottom:22px;">
            <span class="pill pill-good" style="margin-bottom:12px;"><span class="dot-good"></span>No robotic AI praise</span>
            <h1 class="font-display" style="font-size:48px;font-weight:800;">
              Skip the <span style="color:#dc2626;">“Spot on! Game-changer!”</span> filler.
            </h1>
          </div>
          <div class="shot-frame" style="position:relative;z-index:2;width:1080px;border-bottom-left-radius:0;border-bottom-right-radius:0;">
            <img src="{why_onereply}" style="margin-top:-245px;" />
          </div>
        </div>
        """)
    })

    # 6. CWS Screenshot 5: Complete Experience (1280x800)
    specs.append({
        "out": EXPORTS_CWS / "screenshot-5-experience.png",
        "w": 1280, "h": 800, "label": "Light CWS Screenshot 5 — Complete Experience (1280x800)", "group": "Light · Chrome Web Store",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:38px 54px 0;display:flex;flex-direction:column;align-items:center;">
          <div class="watermark">{WATERMARK_QUOTES}</div>
          <div style="position:relative;z-index:2;width:100%;display:flex;align-items:center;justify-content:space-between;margin-bottom:18px;">
            <div>
              <h1 class="font-display" style="font-size:44px;font-weight:800;">Built around <span class="accent">how you write.</span></h1>
              <p class="muted" style="font-size:17px;margin-top:6px;">Voice Studio, clean output checks, thread context, and ⌘↵ speed.</p>
            </div>
            <div class="brand-row"><div class="brand-badge">{ICON_SVG}</div><span class="brand-name">OneReply</span></div>
          </div>
          <div class="shot-frame" style="position:relative;z-index:2;width:1120px;border-bottom-left-radius:0;border-bottom-right-radius:0;">
            <img src="{features_bento}" style="margin-top:-175px;" />
          </div>
        </div>
        """)
    })

    # 7-9. Small Promotional Tiles (440x280) x 3
    specs.append({
        "out": EXPORTS_CWS / "promo-small-1.png",
        "w": 440, "h": 280, "label": "Light Small Promo Tile 1 — Editorial (440x280)", "group": "Light · Chrome Web Store",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:26px 28px;display:flex;flex-direction:column;justify-content:space-between;">
          <div class="watermark" style="width:140px;left:-10px;bottom:-16px;">{WATERMARK_QUOTES}</div>
          <div style="position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;">
            <div class="brand-row"><div class="brand-badge">{ICON_SVG}</div><span class="brand-name" style="font-size:18px;">OneReply</span></div>
            <span class="pill" style="font-size:10px;padding:4px 9px;">Replies for X</span>
          </div>
          <div style="position:relative;z-index:2;">
            <div class="font-display" style="font-size:32px;font-weight:800;line-height:1.06;">Thoughtful replies.<br/><span class="accent">In your voice.</span></div>
            <div class="muted" style="font-size:13.5px;margin-top:8px;">Chrome Side Panel · You hit send.</div>
          </div>
        </div>
        """)
    })

    specs.append({
        "out": EXPORTS_CWS / "promo-small-2.png",
        "w": 440, "h": 280, "label": "Light Small Promo Tile 2 — Sidepanel Preview (440x280)", "group": "Light · Chrome Web Store",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:22px 0 0 24px;display:grid;grid-template-columns:1.05fr 0.95fr;gap:14px;align-items:center;">
          <div class="watermark" style="width:130px;left:-10px;bottom:-16px;">{WATERMARK_QUOTES}</div>
          <div style="position:relative;z-index:2;display:flex;flex-direction:column;gap:10px;padding-bottom:22px;">
            <div class="brand-badge" style="width:32px;height:32px;">{ICON_SVG}</div>
            <div class="font-display" style="font-size:26px;font-weight:800;line-height:1.05;">Replies that <span class="accent">sound like you.</span></div>
            <div class="font-mono muted" style="font-size:11px;">DRAFT WITH ⌘↵</div>
          </div>
          <div class="shot-frame" style="position:relative;z-index:2;width:220px;margin-right:-24px;margin-top:16px;border-bottom-right-radius:0;">
            <img src="{sidepanel_twin}" />
          </div>
        </div>
        """)
    })

    specs.append({
        "out": EXPORTS_CWS / "promo-small-3.png",
        "w": 440, "h": 280, "label": "Light Small Promo Tile 3 — Clean Editorial (440x280)", "group": "Light · Chrome Web Store",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:24px;display:flex;flex-direction:column;justify-content:space-between;">
          <div style="position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;">
            <div class="brand-row"><div class="brand-badge" style="width:28px;height:28px;">{ICON_SVG}</div><span class="brand-name" style="font-size:16px;">OneReply</span></div>
            <span class="font-mono" style="font-size:10.5px;color:#047857;font-weight:600;">● IN YOUR VOICE</span>
          </div>
          <div style="position:relative;z-index:2;padding:12px 14px;border-radius:12px;background:#fefce8;border:1px solid rgba(202,138,4,0.28);">
            <div class="font-mono" style="font-size:10px;color:#a16207;">ROUGH NOTE</div>
            <div class="font-hand" style="font-size:20px;color:#713f12;margin-top:2px;">“idempotency in pg saved me twice”</div>
          </div>
          <div class="font-display" style="position:relative;z-index:2;font-size:20px;font-weight:700;">
            → One click into <span class="accent">your X reply.</span>
          </div>
        </div>
        """)
    })

    # 10-11. Marquee Banners (1400x560) x 2
    specs.append({
        "out": EXPORTS_CWS / "marquee-1.png",
        "w": 1400, "h": 560, "label": "Light Marquee Banner 1 — Editorial Hero (1400x560)", "group": "Light · Chrome Web Store",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:48px 56px;display:grid;grid-template-columns:0.92fr 1.08fr;gap:44px;align-items:center;">
          <div class="watermark" style="width:220px;">{WATERMARK_QUOTES}</div>
          <div style="position:relative;z-index:2;display:flex;flex-direction:column;gap:18px;">
            <div class="brand-row"><div class="brand-badge">{ICON_SVG}</div><span class="brand-name" style="font-size:22px;">OneReply</span></div>
            <h1 class="font-display" style="font-size:52px;font-weight:800;">
              Thoughtful replies.<br/><span class="accent">In your voice.</span>
            </h1>
            <p class="muted" style="font-size:18px;line-height:1.45;">
              Draft and refine replies right beside the conversation on X. Reads thread context, matches your style, and never auto-posts.
            </p>
            <div style="display:flex;gap:10px;margin-top:4px;">
              <span class="pill pill-good"><span class="dot-good"></span>No auto-posting</span>
              <span class="pill">Replies for X</span>
            </div>
          </div>
          <div class="shot-frame" style="position:relative;z-index:2;width:720px;margin-bottom:-80px;">
            <img src="{demo_studio}" />
          </div>
        </div>
        """)
    })

    specs.append({
        "out": EXPORTS_CWS / "marquee-2.png",
        "w": 1400, "h": 560, "label": "Light Marquee Banner 2 — Dual Sidepanel (1400x560)", "group": "Light · Chrome Web Store",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:48px 56px;display:grid;grid-template-columns:0.88fr 1.12fr;gap:36px;align-items:center;">
          <div class="watermark" style="width:220px;">{WATERMARK_QUOTES}</div>
          <div style="position:relative;z-index:2;display:flex;flex-direction:column;gap:18px;">
            <span class="pill" style="align-self:flex-start;">Chrome Extension</span>
            <h1 class="font-display" style="font-size:50px;font-weight:800;">
              Write faster on X <span class="accent">without sounding like AI.</span>
            </h1>
            <p class="muted" style="font-size:18px;line-height:1.45;">
              Tune style, length, tone, and approach right beside your feed.
            </p>
            <div class="brand-row" style="margin-top:6px;"><div class="brand-badge">{ICON_SVG}</div><span class="brand-name">OneReply</span></div>
          </div>
          <div style="position:relative;z-index:2;display:flex;gap:20px;justify-content:flex-end;align-items:flex-start;margin-bottom:-130px;">
            <div class="shot-frame" style="width:340px;"><img src="{sidepanel_twin}" /></div>
            <div class="shot-frame" style="width:340px;margin-top:34px;"><img src="{sidepanel_adjust}" /></div>
          </div>
        </div>
        """)
    })

    # 12. Website OG Image Light (1200x630)
    specs.append({
        "out": EXPORTS_SOC / "og-image.png",
        "w": 1200, "h": 630, "label": "Light Website OG Image (1200x630)", "group": "Light · Social & Launch",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:48px 56px;display:grid;grid-template-columns:1.05fr 0.95fr;gap:40px;align-items:center;">
          <div class="watermark" style="width:220px;">{WATERMARK_QUOTES}</div>
          <div style="position:relative;z-index:2;display:flex;flex-direction:column;justify-content:space-between;height:100%;">
            <div class="brand-row">
              <div class="brand-badge" style="width:40px;height:40px;border-radius:12px;">{ICON_SVG}</div>
              <span class="brand-name" style="font-size:24px;">OneReply</span>
            </div>
            <div>
              <span class="pill" style="margin-bottom:16px;">Replies for X</span>
              <h1 class="font-display" style="font-size:56px;font-weight:800;line-height:1.03;">
                Thoughtful replies.<br/><span class="accent">In your voice.</span>
              </h1>
              <p class="muted" style="font-size:21px;line-height:1.4;margin-top:16px;max-width:500px;">
                Draft and refine replies right beside the conversation on X.
              </p>
            </div>
            <div style="display:flex;align-items:center;gap:14px;">
              <span class="pill pill-good"><span class="dot-good"></span>You review. You hit send.</span>
              <span class="font-mono muted" style="font-size:13px;">onereply.app</span>
            </div>
          </div>
          <div style="position:relative;z-index:2;display:flex;justify-content:flex-end;margin-bottom:-90px;">
            <div class="shot-frame" style="width:410px;border-radius:20px;">
              <img src="{sidepanel_twin}" />
            </div>
          </div>
        </div>
        """)
    })

    # 13. Product Hunt Gallery Light (1270x760)
    specs.append({
        "out": EXPORTS_SOC / "product-hunt-gallery-1.png",
        "w": 1270, "h": 760, "label": "Light Product Hunt Gallery (1270x760)", "group": "Light · Social & Launch",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:42px 54px 0;display:flex;flex-direction:column;align-items:center;">
          <div class="watermark">{WATERMARK_QUOTES}</div>
          <div style="position:relative;z-index:2;width:100%;display:flex;align-items:center;justify-content:space-between;margin-bottom:18px;">
            <div class="brand-row"><div class="brand-badge">{ICON_SVG}</div><span class="brand-name">OneReply</span></div>
            <span class="pill pill-good"><span class="dot-good"></span>Chrome Side Panel · Free to start</span>
          </div>
          <div style="position:relative;z-index:2;text-align:center;margin-bottom:22px;">
            <h1 class="font-display" style="font-size:50px;font-weight:800;">
              Thoughtful replies. <span class="accent">In your voice.</span>
            </h1>
            <p class="muted" style="font-size:18px;margin-top:8px;">Draft and refine replies right beside the conversation on X.</p>
          </div>
          <div class="shot-frame" style="position:relative;z-index:2;width:1020px;border-bottom-left-radius:0;border-bottom-right-radius:0;">
            <img src="{demo_studio}" />
          </div>
        </div>
        """)
    })

    # 14. LinkedIn Square Poster Light (1200x1200)
    specs.append({
        "out": EXPORTS_SOC / "linkedin-square.png",
        "w": 1200, "h": 1200, "label": "Light LinkedIn Square Poster (1200x1200)", "group": "Light · Social & Launch",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:64px 64px 0;display:flex;flex-direction:column;align-items:center;">
          <div class="watermark" style="width:280px;">{WATERMARK_QUOTES}</div>
          <div style="position:relative;z-index:2;width:100%;display:flex;align-items:center;justify-content:space-between;margin-bottom:36px;">
            <div class="brand-row"><div class="brand-badge" style="width:42px;height:42px;">{ICON_SVG}</div><span class="brand-name" style="font-size:24px;">OneReply</span></div>
            <span class="pill">Replies for X</span>
          </div>
          <div style="position:relative;z-index:2;text-align:center;margin-bottom:40px;">
            <h1 class="font-display" style="font-size:66px;font-weight:800;line-height:1.02;">
              Thoughtful replies.<br/><span class="accent">In your voice.</span>
            </h1>
            <p class="muted" style="font-size:22px;margin-top:18px;">Draft and refine replies right beside the conversation on X.</p>
          </div>
          <div class="shot-frame" style="position:relative;z-index:2;width:1040px;border-bottom-left-radius:0;border-bottom-right-radius:0;">
            <img src="{demo_studio}" />
          </div>
        </div>
        """)
    })

    # 15. LinkedIn Landscape Poster Light (1200x627)
    specs.append({
        "out": EXPORTS_SOC / "linkedin-landscape.png",
        "w": 1200, "h": 627, "label": "Light LinkedIn Landscape Poster (1200x627)", "group": "Light · Social & Launch",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:44px 52px;display:grid;grid-template-columns:1fr 1fr;gap:36px;align-items:center;">
          <div class="watermark" style="width:200px;">{WATERMARK_QUOTES}</div>
          <div style="position:relative;z-index:2;display:flex;flex-direction:column;gap:18px;">
            <div class="brand-row"><div class="brand-badge">{ICON_SVG}</div><span class="brand-name" style="font-size:22px;">OneReply</span></div>
            <h1 class="font-display" style="font-size:50px;font-weight:800;">
              Thoughtful replies. <span class="accent">In your voice.</span>
            </h1>
            <p class="muted" style="font-size:18px;line-height:1.45;">
              Draft and refine replies right beside the conversation on X.
            </p>
            <div style="display:flex;gap:10px;">
              <span class="pill pill-good"><span class="dot-good"></span>No auto-posting</span>
              <span class="pill">⌘↵ Insert</span>
            </div>
          </div>
          <div class="shot-frame" style="position:relative;z-index:2;width:540px;">
            <img src="{demo_studio}" />
          </div>
        </div>
        """)
    })

    # 16. X Launch Banner Light (1600x900)
    specs.append({
        "out": EXPORTS_SOC / "x-launch-banner.png",
        "w": 1600, "h": 900, "label": "Light X Launch Banner (1600x900)", "group": "Light · Social & Launch",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:56px 72px 0;display:flex;flex-direction:column;align-items:center;">
          <div class="watermark" style="width:260px;">{WATERMARK_QUOTES}</div>
          <div style="position:relative;z-index:2;width:100%;display:flex;align-items:center;justify-content:space-between;margin-bottom:24px;">
            <div class="brand-row"><div class="brand-badge" style="width:40px;height:40px;">{ICON_SVG}</div><span class="brand-name" style="font-size:24px;">OneReply</span></div>
            <div style="display:flex;gap:12px;">
              <span class="pill pill-good"><span class="dot-good"></span>No auto-posting</span>
              <span class="pill">20 free AI actions/day</span>
            </div>
          </div>
          <div style="position:relative;z-index:2;text-align:center;margin-bottom:30px;">
            <h1 class="font-display" style="font-size:64px;font-weight:800;">
              Thoughtful replies. <span class="accent">In your voice.</span>
            </h1>
          </div>
          <div class="shot-frame" style="position:relative;z-index:2;width:1260px;border-bottom-left-radius:0;border-bottom-right-radius:0;">
            <img src="{demo_studio}" />
          </div>
        </div>
        """)
    })

    # 17. Feature Announcement Portrait Light (1080x1350)
    specs.append({
        "out": EXPORTS_SOC / "feature-announcement.png",
        "w": 1080, "h": 1350, "label": "Light Feature Announcement (1080x1350)", "group": "Light · Social & Launch",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:64px 64px 0;display:flex;flex-direction:column;align-items:center;">
          <div class="watermark" style="width:260px;">{WATERMARK_QUOTES}</div>
          <div style="position:relative;z-index:2;width:100%;display:flex;align-items:center;justify-content:space-between;margin-bottom:32px;">
            <div class="brand-row"><div class="brand-badge" style="width:40px;height:40px;">{ICON_SVG}</div><span class="brand-name" style="font-size:22px;">OneReply</span></div>
            <span class="pill">Voice &amp; Tone Controls</span>
          </div>
          <div style="position:relative;z-index:2;text-align:center;margin-bottom:42px;">
            <h1 class="font-display" style="font-size:62px;font-weight:800;line-height:1.04;">
              Dial in your <span class="accent">style, tone &amp; length</span> in one tap.
            </h1>
            <p class="muted" style="font-size:21px;margin-top:16px;">Plain, Sharp, or Expert. Casual, Warm, Witty, or Direct.</p>
          </div>
          <div class="shot-frame" style="position:relative;z-index:2;width:540px;border-bottom-left-radius:0;border-bottom-right-radius:0;">
            <img src="{sidepanel_adjust}" />
          </div>
        </div>
        """)
    })

    # 18. Website Hero Graphic Light (1920x1080)
    specs.append({
        "out": EXPORTS_SOC / "website-hero.png",
        "w": 1920, "h": 1080, "label": "Light Website Hero Graphic (1920x1080)", "group": "Light · Social & Launch",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:64px 88px 0;display:flex;flex-direction:column;align-items:center;">
          <div class="watermark" style="width:300px;">{WATERMARK_QUOTES}</div>
          <div style="position:relative;z-index:2;width:100%;display:flex;align-items:center;justify-content:space-between;margin-bottom:28px;">
            <div class="brand-row"><div class="brand-badge" style="width:44px;height:44px;">{ICON_SVG}</div><span class="brand-name" style="font-size:26px;">OneReply</span></div>
            <div style="display:flex;gap:12px;">
              <span class="pill pill-good"><span class="dot-good"></span>No auto-posting</span>
              <span class="pill">20 free AI actions/day</span>
              <span class="pill">Draft with ⌘↵</span>
            </div>
          </div>
          <div style="position:relative;z-index:2;text-align:center;margin-bottom:34px;">
            <h1 class="font-display" style="font-size:74px;font-weight:800;">
              Thoughtful replies. <span class="accent">In your voice.</span>
            </h1>
            <p class="muted" style="font-size:24px;margin-top:14px;">Draft and refine replies right beside the conversation on X.</p>
          </div>
          <div class="shot-frame" style="position:relative;z-index:2;width:1440px;border-bottom-left-radius:0;border-bottom-right-radius:0;">
            <img src="{demo_studio}" />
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
            page = browser.new_page(viewport={"width": item["w"], "height": item["h"]}, device_scale_factor=2)
            tpl_path = TEMPLATES / (item["out"].stem + ".html")
            tpl_path.write_text(item["html"])
            page.goto(tpl_path.as_uri(), wait_until="load")
            page.evaluate("() => document.fonts.ready")
            page.wait_for_timeout(800)
            tmp_path = item["out"].with_suffix(".2x.png")
            page.screenshot(path=str(tmp_path))
            page.close()
            with Image.open(tmp_path) as im:
                im_1x = im.resize((item["w"], item["h"]), Image.Resampling.LANCZOS)
                im_1x.save(item["out"], format="PNG", compress_level=6)
            tmp_path.unlink(missing_ok=True)
        browser.close()

    # Rebuild preview/index.html to show BOTH Dark & Light editions
    dark_files = sorted((MKT / "exports" / "chrome-store").glob("*.png")) + sorted((MKT / "exports" / "social").glob("*.png"))
    light_files = sorted(EXPORTS_CWS.glob("*.png")) + sorted(EXPORTS_SOC.glob("*.png"))

    def make_cards(files, theme_label):
        out = []
        for f in files:
            rel = f.relative_to(MKT)
            out.append(f"""
            <div class="card">
              <div class="meta"><span>{f.name}</span><span class="badge">{theme_label} · {f.parent.name}</span></div>
              <img src="../{rel}" alt="{f.name}" />
            </div>""")
        return "".join(out)

    gallery_html = f"""<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>OneReply Marketing Asset Gallery (Dark + Light)</title>
<style>
  body {{ background:#07080b; color:#f5f5f6; font-family:-apple-system,sans-serif; padding:40px; margin:0; }}
  h1 {{ font-size:28px; margin:0 0 8px; }}
  h2 {{ font-size:20px; margin:40px 0 16px; color:#a5b4fc; }}
  p {{ color:rgba(245,245,246,0.65); margin:0 0 24px; }}
  .grid {{ display:grid; grid-template-columns:repeat(auto-fill, minmax(460px, 1fr)); gap:24px; }}
  .card {{ background:#0e1017; border:1px solid rgba(255,255,255,0.12); border-radius:14px; padding:16px; }}
  .meta {{ display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; font-size:13px; font-weight:600; }}
  .badge {{ font-size:11px; color:#a5b4fc; background:rgba(165,180,252,0.12); padding:3px 8px; border-radius:999px; }}
  img {{ width:100%; height:auto; border-radius:8px; border:1px solid rgba(255,255,255,0.08); display:block; }}
</style></head>
<body>
  <h1>OneReply — Marketing Asset Studio Gallery</h1>
  <p>Dark Edition ({len(dark_files)} assets) + Light Edition ({len(light_files)} assets) — 36 total PNGs from real UI screenshots.</p>
  <h2>Light Edition (Soft Lavender Wash + Real Light UI)</h2>
  <div class="grid">{make_cards(light_files, "Light")}</div>
  <h2>Dark Edition (Midnight Craft + Real Dark UI)</h2>
  <div class="grid">{make_cards(dark_files, "Dark")}</div>
</body></html>"""
    (PREVIEW / "index.html").write_text(gallery_html)
    print(f"Exported {len(specs)} Light assets + updated preview/index.html")

if __name__ == "__main__":
    main()
