import base64
import json
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
MKT = ROOT / "marketing"
SHOTS = MKT / "screenshots"
EXPORTS_CWS = MKT / "exports" / "chrome-store"
EXPORTS_SOC = MKT / "exports" / "social"
TEMPLATES = MKT / "templates"
PREVIEW = MKT / "preview"

for d in (EXPORTS_CWS, EXPORTS_SOC, TEMPLATES, PREVIEW):
    d.mkdir(parents=True, exist_ok=True)

ICON_SVG = (MKT / "brand" / "logos" / "icon.svg").read_text()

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
  background: #07080b;
  color: #f5f5f6;
  font-family: 'Satoshi', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  -webkit-font-smoothing: antialiased;
}}
.canvas {{
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background:
    radial-gradient(ellipse 75% 60% at 72% 18%, rgba(88, 72, 198, 0.28) 0%, rgba(21, 22, 31, 0.55) 45%, #07080b 82%),
    #07080b;
}}
.dot-grid {{
  position: absolute;
  inset: 0;
  background-image: radial-gradient(rgba(255, 255, 255, 0.065) 1px, transparent 1px);
  background-size: 24px 24px;
  mask-image: radial-gradient(ellipse 90% 90% at 50% 40%, #000 35%, transparent 100%);
  pointer-events: none;
}}
.font-display {{
  font-family: 'Cabinet Grotesk', 'Satoshi', -apple-system, sans-serif;
  letter-spacing: -0.03em;
  line-height: 1.02;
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
  background: linear-gradient(145deg, rgba(165, 180, 252, 0.16), rgba(120, 87, 246, 0.22));
  border: 1px solid rgba(165, 180, 252, 0.28);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #f5f5f6;
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.16), 0 8px 24px rgba(0,0,0,0.45);
}}
.brand-badge svg {{ width: 18px; height: 18px; }}
.brand-name {{
  font-family: 'Cabinet Grotesk', 'Satoshi', sans-serif;
  font-weight: 700;
  font-size: 20px;
  letter-spacing: -0.02em;
  color: #f5f5f6;
}}
.pill {{
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border-radius: 999px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 11.5px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.045);
  color: rgba(245, 245, 246, 0.85);
}}
.pill-good {{
  border-color: rgba(52, 211, 153, 0.32);
  background: rgba(52, 211, 153, 0.10);
  color: #a7f3d0;
}}
.dot-good {{
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: #34d399;
  box-shadow: 0 0 10px rgba(52, 211, 153, 0.85);
}}
.dot-accent {{
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: #a5b4fc;
}}
.accent {{ color: #a5b4fc; }}
.muted {{ color: rgba(245, 245, 246, 0.68); }}
.shot-frame {{
  border-radius: 18px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(11, 12, 17, 0.92);
  box-shadow:
    0 28px 70px -16px rgba(0, 0, 0, 0.88),
    0 0 0 1px rgba(255, 255, 255, 0.05),
    inset 0 1px 0 rgba(255, 255, 255, 0.14);
  overflow: hidden;
}}
.shot-frame img {{
  display: block;
  width: 100%;
  height: auto;
  image-rendering: -webkit-optimize-contrast;
}}
"""

def wrap_html(body: str, extra_css: str = "") -> str:
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<link rel="preconnect" href="https://api.fontshare.com" />
<link href="https://api.fontshare.com/v2/css?f[]=satoshi@400,500,700&f[]=cabinet-grotesk@600,700,800&display=swap" rel="stylesheet" />
<style>{BASE_CSS}\n{extra_css}</style>
</head>
<body>{body}</body>
</html>"""

def build_specs():
    demo_studio = b64_img("demo-studio.png")
    sidepanel_twin = b64_img("sidepanel-twin.png")
    sidepanel_adjust = b64_img("sidepanel-adjust.png")
    why_onereply = b64_img("why-onereply.png")
    features_bento = b64_img("features-bento.png")

    specs = []

    # 1. Extension Icon 128x128
    specs.append({
        "out": EXPORTS_CWS / "icon-128.png",
        "w": 128, "h": 128, "label": "CWS Extension Icon (128x128)", "group": "Chrome Web Store",
        "html": wrap_html(f"""
        <div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:#07080b;">
          <div style="width:112px;height:112px;border-radius:28px;background:radial-gradient(circle at 28% 22%, #3b2f7a 0%, #161829 58%, #0b0c12 100%);border:2px solid rgba(165,180,252,0.34);box-shadow:inset 0 2px 0 rgba(255,255,255,0.2), 0 8px 20px rgba(0,0,0,0.6);display:flex;align-items:center;justify-content:center;color:#f5f5f6;">
            <div style="width:58px;height:58px;display:flex;align-items:center;justify-content:center;">{ICON_SVG}</div>
          </div>
        </div>
        """)
    })

    # 2. CWS Screenshot 1: Hero (1280x800)
    specs.append({
        "out": EXPORTS_CWS / "screenshot-1-hero.png",
        "w": 1280, "h": 800, "label": "CWS Screenshot 1 — Hero (1280x800)", "group": "Chrome Web Store",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:44px 54px 0;display:flex;flex-direction:column;align-items:center;">
          <div class="dot-grid"></div>
          <div style="position:relative;z-index:2;width:100%;display:flex;align-items:center;justify-content:space-between;margin-bottom:22px;">
            <div class="brand-row"><div class="brand-badge">{ICON_SVG}</div><span class="brand-name">OneReply</span></div>
            <div style="display:flex;gap:10px;">
              <span class="pill pill-good"><span class="dot-good"></span>No auto-posting</span>
              <span class="pill">Draft with ⌘↵</span>
            </div>
          </div>
          <div style="position:relative;z-index:2;text-align:center;margin-bottom:26px;">
            <h1 class="font-display" style="font-size:52px;font-weight:800;">
              Your thoughts. Your voice. <span class="accent">Better replies on X.</span>
            </h1>
            <p class="muted" style="font-size:19px;margin-top:10px;">Draft human-sounding replies beside any X post. You review, you hit send.</p>
          </div>
          <div class="shot-frame" style="position:relative;z-index:2;width:1040px;border-bottom-left-radius:0;border-bottom-right-radius:0;">
            <img src="{demo_studio}" style="margin-top:-72px;" />
          </div>
        </div>
        """)
    })

    # 3. CWS Screenshot 2: Core Workflow (1280x800)
    specs.append({
        "out": EXPORTS_CWS / "screenshot-2-workflow.png",
        "w": 1280, "h": 800, "label": "CWS Screenshot 2 — Core Workflow (1280x800)", "group": "Chrome Web Store",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:52px 64px;display:grid;grid-template-columns:1.1fr 0.9fr;gap:48px;align-items:center;">
          <div class="dot-grid"></div>
          <div style="position:relative;z-index:2;display:flex;flex-direction:column;gap:22px;">
            <div class="brand-row"><div class="brand-badge">{ICON_SVG}</div><span class="brand-name">OneReply</span></div>
            <span class="pill" style="align-self:flex-start;"><span class="dot-accent"></span>Chrome Side Panel</span>
            <h1 class="font-display" style="font-size:50px;font-weight:800;">
              Right beside your feed.<br/><span class="accent">Zero tab switching.</span>
            </h1>
            <p class="muted" style="font-size:18px;line-height:1.5;max-width:480px;">
              Open any post on X, add a quick rough note or leave it blank, and insert a draft straight into the reply box.
            </p>
            <div style="display:flex;flex-direction:column;gap:12px;margin-top:6px;">
              <div style="display:flex;align-items:center;gap:14px;padding:14px 18px;border-radius:14px;background:rgba(255,255,255,0.035);border:1px solid rgba(255,255,255,0.10);">
                <span class="font-mono accent" style="font-size:13px;font-weight:600;">01</span>
                <span style="font-size:15.5px;font-weight:500;">Reads the open post, quoted tweet &amp; nearby replies</span>
              </div>
              <div style="display:flex;align-items:center;gap:14px;padding:14px 18px;border-radius:14px;background:rgba(255,255,255,0.035);border:1px solid rgba(255,255,255,0.10);">
                <span class="font-mono accent" style="font-size:13px;font-weight:600;">02</span>
                <span style="font-size:15.5px;font-weight:500;">Turns your rough note into a natural reply</span>
              </div>
              <div style="display:flex;align-items:center;gap:14px;padding:14px 18px;border-radius:14px;background:rgba(52,211,153,0.08);border:1px solid rgba(52,211,153,0.24);">
                <span class="font-mono" style="font-size:13px;font-weight:600;color:#34d399;">03</span>
                <span style="font-size:15.5px;font-weight:500;">One-click Insert into reply — you always hit send</span>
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
        "w": 1280, "h": 800, "label": "CWS Screenshot 3 — Voice & Tone (1280x800)", "group": "Chrome Web Store",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:52px 64px;display:grid;grid-template-columns:0.9fr 1.1fr;gap:48px;align-items:center;">
          <div class="dot-grid"></div>
          <div style="position:relative;z-index:2;display:flex;justify-content:center;">
            <div class="shot-frame" style="width:410px;border-radius:22px;">
              <img src="{sidepanel_adjust}" />
            </div>
          </div>
          <div style="position:relative;z-index:2;display:flex;flex-direction:column;gap:22px;">
            <span class="pill" style="align-self:flex-start;"><span class="dot-accent"></span>Voice &amp; Tone Controls</span>
            <h1 class="font-display" style="font-size:50px;font-weight:800;">
              Your voice, your tone.<br/><span class="accent">Tuned in one click.</span>
            </h1>
            <p class="muted" style="font-size:18px;line-height:1.5;">
              Dial in style, length, tone, and reply approach—or refine any draft with quick chips like Shorter, More direct, and Humanize.
            </p>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:6px;">
              <div style="padding:14px 16px;border-radius:14px;background:rgba(255,255,255,0.035);border:1px solid rgba(255,255,255,0.10);">
                <div class="font-mono muted" style="font-size:11px;text-transform:uppercase;">Style</div>
                <div style="font-size:15px;font-weight:600;margin-top:4px;">Plain · Sharp · Expert</div>
              </div>
              <div style="padding:14px 16px;border-radius:14px;background:rgba(255,255,255,0.035);border:1px solid rgba(255,255,255,0.10);">
                <div class="font-mono muted" style="font-size:11px;text-transform:uppercase;">Length</div>
                <div style="font-size:15px;font-weight:600;margin-top:4px;">Short · Medium · Long</div>
              </div>
              <div style="padding:14px 16px;border-radius:14px;background:rgba(255,255,255,0.035);border:1px solid rgba(255,255,255,0.10);">
                <div class="font-mono muted" style="font-size:11px;text-transform:uppercase;">Tone</div>
                <div style="font-size:15px;font-weight:600;margin-top:4px;">Casual · Warm · Witty · Direct</div>
              </div>
              <div style="padding:14px 16px;border-radius:14px;background:rgba(255,255,255,0.035);border:1px solid rgba(255,255,255,0.10);">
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
        "w": 1280, "h": 800, "label": "CWS Screenshot 4 — Authentic Replies (1280x800)", "group": "Chrome Web Store",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:38px 54px 0;display:flex;flex-direction:column;align-items:center;">
          <div class="dot-grid"></div>
          <div style="position:relative;z-index:2;text-align:center;margin-bottom:22px;">
            <span class="pill pill-good" style="margin-bottom:12px;"><span class="dot-good"></span>No robotic AI praise</span>
            <h1 class="font-display" style="font-size:48px;font-weight:800;">
              Skip the <span style="color:#fca5a5;">“Spot on! Game-changer!”</span> filler.
            </h1>
          </div>
          <div class="shot-frame" style="position:relative;z-index:2;width:1080px;border-bottom-left-radius:0;border-bottom-right-radius:0;">
            <img src="{why_onereply}" style="margin-top:-250px;" />
          </div>
        </div>
        """)
    })

    # 6. CWS Screenshot 5: Complete Experience (1280x800)
    specs.append({
        "out": EXPORTS_CWS / "screenshot-5-experience.png",
        "w": 1280, "h": 800, "label": "CWS Screenshot 5 — Complete Experience (1280x800)", "group": "Chrome Web Store",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:38px 54px 0;display:flex;flex-direction:column;align-items:center;">
          <div class="dot-grid"></div>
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

    # 7-9. Small Promotional Tiles (440x280) x 3 variations
    specs.append({
        "out": EXPORTS_CWS / "promo-small-1.png",
        "w": 440, "h": 280, "label": "Small Promo Tile 1 — Editorial Minimal (440x280)", "group": "Chrome Web Store",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:26px 28px;display:flex;flex-direction:column;justify-content:space-between;">
          <div class="dot-grid"></div>
          <div style="position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;">
            <div class="brand-row"><div class="brand-badge">{ICON_SVG}</div><span class="brand-name" style="font-size:18px;">OneReply</span></div>
            <span class="pill pill-good" style="font-size:10px;padding:4px 9px;"><span class="dot-good"></span>For X</span>
          </div>
          <div style="position:relative;z-index:2;">
            <div class="font-display" style="font-size:32px;font-weight:800;line-height:1.06;">Your voice.<br/><span class="accent">Better replies on X.</span></div>
            <div class="muted" style="font-size:13.5px;margin-top:8px;">Chrome Side Panel · You hit send.</div>
          </div>
        </div>
        """)
    })

    specs.append({
        "out": EXPORTS_CWS / "promo-small-2.png",
        "w": 440, "h": 280, "label": "Small Promo Tile 2 — Sidepanel Preview (440x280)", "group": "Chrome Web Store",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:22px 0 0 24px;display:grid;grid-template-columns:1.05fr 0.95fr;gap:14px;align-items:center;">
          <div class="dot-grid"></div>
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
        "w": 440, "h": 280, "label": "Small Promo Tile 3 — Rough Note to Reply (440x280)", "group": "Chrome Web Store",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:24px;display:flex;flex-direction:column;justify-content:space-between;">
          <div class="dot-grid"></div>
          <div style="position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;">
            <div class="brand-row"><div class="brand-badge" style="width:28px;height:28px;">{ICON_SVG}</div><span class="brand-name" style="font-size:16px;">OneReply</span></div>
            <span class="font-mono" style="font-size:10.5px;color:#34d399;">● IN YOUR VOICE</span>
          </div>
          <div style="position:relative;z-index:2;padding:12px 14px;border-radius:12px;background:rgba(251,191,36,0.08);border:1px solid rgba(251,191,36,0.24);">
            <div class="font-mono" style="font-size:10px;color:rgba(251,191,36,0.8);">ROUGH NOTE</div>
            <div class="font-hand" style="font-size:20px;color:#fef3c7;margin-top:2px;">“idempotency in pg saved me twice”</div>
          </div>
          <div class="font-display" style="position:relative;z-index:2;font-size:20px;font-weight:700;">
            → One click into <span class="accent">your X reply.</span>
          </div>
        </div>
        """)
    })

    # 10-11. Marquee Promotional Banners (1400x560) x 2 variations
    specs.append({
        "out": EXPORTS_CWS / "marquee-1.png",
        "w": 1400, "h": 560, "label": "Marquee Banner 1 — Product Hero (1400x560)", "group": "Chrome Web Store",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:48px 56px;display:grid;grid-template-columns:0.92fr 1.08fr;gap:44px;align-items:center;">
          <div class="dot-grid"></div>
          <div style="position:relative;z-index:2;display:flex;flex-direction:column;gap:18px;">
            <div class="brand-row"><div class="brand-badge">{ICON_SVG}</div><span class="brand-name" style="font-size:22px;">OneReply</span></div>
            <h1 class="font-display" style="font-size:52px;font-weight:800;">
              Your thoughts.<br/>Your voice.<br/><span class="accent">Better replies on X.</span>
            </h1>
            <p class="muted" style="font-size:18px;line-height:1.45;">
              A Chrome Side Panel that reads thread context, learns your style, and drafts replies you actually want to send.
            </p>
            <div style="display:flex;gap:10px;margin-top:4px;">
              <span class="pill pill-good"><span class="dot-good"></span>No auto-posting</span>
              <span class="pill">20 free AI actions/day</span>
            </div>
          </div>
          <div class="shot-frame" style="position:relative;z-index:2;width:720px;margin-bottom:-80px;">
            <img src="{demo_studio}" style="margin-top:-70px;" />
          </div>
        </div>
        """)
    })

    specs.append({
        "out": EXPORTS_CWS / "marquee-2.png",
        "w": 1400, "h": 560, "label": "Marquee Banner 2 — Dual Sidepanel Showcase (1400x560)", "group": "Chrome Web Store",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:48px 56px;display:grid;grid-template-columns:0.88fr 1.12fr;gap:36px;align-items:center;">
          <div class="dot-grid"></div>
          <div style="position:relative;z-index:2;display:flex;flex-direction:column;gap:18px;">
            <span class="pill" style="align-self:flex-start;"><span class="dot-accent"></span>Chrome Extension</span>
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

    # 12. Website OG Image (1200x630) — following og-image/SKILL.md
    specs.append({
        "out": EXPORTS_SOC / "og-image.png",
        "w": 1200, "h": 630, "label": "Website OG Image (1200x630 — og-image skill)", "group": "Social & Launch",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:48px 56px;display:grid;grid-template-columns:1.05fr 0.95fr;gap:40px;align-items:center;">
          <div class="dot-grid"></div>
          <div style="position:relative;z-index:2;display:flex;flex-direction:column;justify-content:space-between;height:100%;">
            <div class="brand-row">
              <div class="brand-badge" style="width:40px;height:40px;border-radius:12px;">{ICON_SVG}</div>
              <span class="brand-name" style="font-size:24px;">OneReply</span>
            </div>
            <div>
              <h1 class="font-display" style="font-size:58px;font-weight:800;line-height:1.02;">
                Your thoughts.<br/>Your voice.<br/><span class="accent">Better replies on X.</span>
              </h1>
              <p class="muted" style="font-size:21px;line-height:1.4;margin-top:18px;max-width:520px;">
                Chrome Side Panel that reads thread context and drafts replies in your voice.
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

    # 13. Product Hunt Gallery (1270x760)
    specs.append({
        "out": EXPORTS_SOC / "product-hunt-gallery-1.png",
        "w": 1270, "h": 760, "label": "Product Hunt Gallery (1270x760)", "group": "Social & Launch",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:42px 54px 0;display:flex;flex-direction:column;align-items:center;">
          <div class="dot-grid"></div>
          <div style="position:relative;z-index:2;width:100%;display:flex;align-items:center;justify-content:space-between;margin-bottom:18px;">
            <div class="brand-row"><div class="brand-badge">{ICON_SVG}</div><span class="brand-name">OneReply</span></div>
            <span class="pill pill-good"><span class="dot-good"></span>Chrome Side Panel · Free to start</span>
          </div>
          <div style="position:relative;z-index:2;text-align:center;margin-bottom:22px;">
            <h1 class="font-display" style="font-size:50px;font-weight:800;">
              Your thoughts. Your voice. <span class="accent">Better replies on X.</span>
            </h1>
            <p class="muted" style="font-size:18px;margin-top:8px;">Share a rough note. Get a reply that sounds like you. You hit send.</p>
          </div>
          <div class="shot-frame" style="position:relative;z-index:2;width:1020px;border-bottom-left-radius:0;border-bottom-right-radius:0;">
            <img src="{demo_studio}" style="margin-top:-70px;" />
          </div>
        </div>
        """)
    })

    # 14. LinkedIn Launch Poster Square (1200x1200)
    specs.append({
        "out": EXPORTS_SOC / "linkedin-square.png",
        "w": 1200, "h": 1200, "label": "LinkedIn Square Poster (1200x1200)", "group": "Social & Launch",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:64px 64px 0;display:flex;flex-direction:column;align-items:center;">
          <div class="dot-grid"></div>
          <div style="position:relative;z-index:2;width:100%;display:flex;align-items:center;justify-content:space-between;margin-bottom:36px;">
            <div class="brand-row"><div class="brand-badge" style="width:42px;height:42px;">{ICON_SVG}</div><span class="brand-name" style="font-size:24px;">OneReply</span></div>
            <span class="pill pill-good"><span class="dot-good"></span>Chrome Extension</span>
          </div>
          <div style="position:relative;z-index:2;text-align:center;margin-bottom:40px;">
            <h1 class="font-display" style="font-size:66px;font-weight:800;line-height:1.02;">
              Your thoughts.<br/>Your voice.<br/><span class="accent">Better replies on X.</span>
            </h1>
            <p class="muted" style="font-size:22px;margin-top:18px;">No auto-posting. Reads the open thread and drafts in your style.</p>
          </div>
          <div class="shot-frame" style="position:relative;z-index:2;width:1040px;border-bottom-left-radius:0;border-bottom-right-radius:0;">
            <img src="{demo_studio}" style="margin-top:-68px;" />
          </div>
        </div>
        """)
    })

    # 15. LinkedIn Landscape Poster (1200x627)
    specs.append({
        "out": EXPORTS_SOC / "linkedin-landscape.png",
        "w": 1200, "h": 627, "label": "LinkedIn Landscape Poster (1200x627)", "group": "Social & Launch",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:44px 52px;display:grid;grid-template-columns:1fr 1fr;gap:36px;align-items:center;">
          <div class="dot-grid"></div>
          <div style="position:relative;z-index:2;display:flex;flex-direction:column;gap:18px;">
            <div class="brand-row"><div class="brand-badge">{ICON_SVG}</div><span class="brand-name" style="font-size:22px;">OneReply</span></div>
            <h1 class="font-display" style="font-size:50px;font-weight:800;">
              Better replies on X, <span class="accent">still in your voice.</span>
            </h1>
            <p class="muted" style="font-size:18px;line-height:1.45;">
              Draft thoughtful replies from the Chrome side panel without leaving your feed.
            </p>
            <div style="display:flex;gap:10px;">
              <span class="pill pill-good"><span class="dot-good"></span>No auto-posting</span>
              <span class="pill">⌘↵ Insert</span>
            </div>
          </div>
          <div class="shot-frame" style="position:relative;z-index:2;width:540px;">
            <img src="{demo_studio}" style="margin-top:-66px;" />
          </div>
        </div>
        """)
    })

    # 16. X Launch Banner (1600x900)
    specs.append({
        "out": EXPORTS_SOC / "x-launch-banner.png",
        "w": 1600, "h": 900, "label": "X Launch Banner (1600x900)", "group": "Social & Launch",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:56px 72px 0;display:flex;flex-direction:column;align-items:center;">
          <div class="dot-grid"></div>
          <div style="position:relative;z-index:2;width:100%;display:flex;align-items:center;justify-content:space-between;margin-bottom:24px;">
            <div class="brand-row"><div class="brand-badge" style="width:40px;height:40px;">{ICON_SVG}</div><span class="brand-name" style="font-size:24px;">OneReply</span></div>
            <div style="display:flex;gap:12px;">
              <span class="pill pill-good"><span class="dot-good"></span>No auto-posting</span>
              <span class="pill">20 free AI actions/day</span>
            </div>
          </div>
          <div style="position:relative;z-index:2;text-align:center;margin-bottom:30px;">
            <h1 class="font-display" style="font-size:64px;font-weight:800;">
              Your thoughts. Your voice. <span class="accent">Better replies on X.</span>
            </h1>
          </div>
          <div class="shot-frame" style="position:relative;z-index:2;width:1260px;border-bottom-left-radius:0;border-bottom-right-radius:0;">
            <img src="{demo_studio}" style="margin-top:-72px;" />
          </div>
        </div>
        """)
    })

    # 17. Feature Announcement Portrait (1080x1350)
    specs.append({
        "out": EXPORTS_SOC / "feature-announcement.png",
        "w": 1080, "h": 1350, "label": "Feature Announcement (1080x1350)", "group": "Social & Launch",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:64px 64px 0;display:flex;flex-direction:column;align-items:center;">
          <div class="dot-grid"></div>
          <div style="position:relative;z-index:2;width:100%;display:flex;align-items:center;justify-content:space-between;margin-bottom:32px;">
            <div class="brand-row"><div class="brand-badge" style="width:40px;height:40px;">{ICON_SVG}</div><span class="brand-name" style="font-size:22px;">OneReply</span></div>
            <span class="pill"><span class="dot-accent"></span>Voice &amp; Tone Controls</span>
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

    # 18. Website Hero Graphic (1920x1080)
    specs.append({
        "out": EXPORTS_SOC / "website-hero.png",
        "w": 1920, "h": 1080, "label": "Website Hero Graphic (1920x1080)", "group": "Social & Launch",
        "html": wrap_html(f"""
        <div class="canvas" style="padding:64px 88px 0;display:flex;flex-direction:column;align-items:center;">
          <div class="dot-grid"></div>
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
              Your thoughts. Your voice. <span class="accent">Better replies on X.</span>
            </h1>
            <p class="muted" style="font-size:24px;margin-top:14px;">Share what you think. Get a reply that sounds like you. You hit send.</p>
          </div>
          <div class="shot-frame" style="position:relative;z-index:2;width:1440px;border-bottom-left-radius:0;border-bottom-right-radius:0;">
            <img src="{demo_studio}" style="margin-top:-74px;" />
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

    # Build preview gallery HTML
    cards = []
    for item in specs:
        rel = item["out"].relative_to(MKT)
        cards.append(f"""
        <div class="card">
          <div class="meta"><span>{item['label']}</span><span class="badge">{item['group']}</span></div>
          <img src="../{rel}" alt="{item['label']}" />
        </div>
        """)
    gallery_html = f"""<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>OneReply Marketing Asset Gallery</title>
<style>
  body {{ background:#07080b; color:#f5f5f6; font-family:-apple-system,sans-serif; padding:40px; margin:0; }}
  h1 {{ font-size:28px; margin:0 0 8px; }}
  p {{ color:rgba(245,245,246,0.65); margin:0 0 32px; }}
  .grid {{ display:grid; grid-template-columns:repeat(auto-fill, minmax(460px, 1fr)); gap:24px; }}
  .card {{ background:#0e1017; border:1px solid rgba(255,255,255,0.12); border-radius:14px; padding:16px; }}
  .meta {{ display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; font-size:13px; font-weight:600; }}
  .badge {{ font-size:11px; color:#a5b4fc; background:rgba(165,180,252,0.12); padding:3px 8px; border-radius:999px; }}
  img {{ width:100%; height:auto; border-radius:8px; border:1px solid rgba(255,255,255,0.08); display:block; }}
</style></head>
<body>
  <h1>OneReply — Marketing Asset Studio Gallery</h1>
  <p>Generated from real UI screenshots &amp; live design tokens ({len(specs)} assets).</p>
  <div class="grid">{''.join(cards)}</div>
</body></html>"""
    (PREVIEW / "index.html").write_text(gallery_html)
    print(f"Exported {len(specs)} assets + preview/index.html")

if __name__ == "__main__":
    main()
