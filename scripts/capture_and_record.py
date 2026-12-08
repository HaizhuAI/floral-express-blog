#!/usr/bin/env python3
"""
Automated visual QA + high-precision 1080p MP4 showcase recorder for Floral Express.
1. Serves local preview (expects http://127.0.0.1:8788 running) & optionally Workbench UI (http://127.0.0.1:47891).
2. Audits console errors, broken images, nav wrapping, font loading, and horizontal overflow (desktop & mobile).
3. Captures crisp PNG screenshots for visual inspection and GitHub README.
4. Composites real Playwright-rendered 4-act scroll typography overlays (Cormorant Garamond + Plus Jakarta Sans)
   onto the native 1920x1080 Veo 3.1 seasonal flower train video via FFmpeg, producing:
   - media-stage/floral-express-showcase.mp4 (1920x1080, 24fps, 14.8s synchronized 4-season scroll reel)
   - docs/screenshots/floral-express-preview.gif (960x540 animated preview for GitHub README)
"""

import json
import os
import shutil
import subprocess
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SHOTS_DIR = ROOT / "docs" / "screenshots"
MEDIA_RAW = ROOT / "media-raw"
MEDIA_STAGE = ROOT / "media-stage"
TMP_OVERLAY = ROOT / "media-raw" / "_reel_overlay"
BASE_URL = os.environ.get("PREVIEW_URL", "http://127.0.0.1:8788")
WB_URL = os.environ.get("WORKBENCH_URL", "http://127.0.0.1:47891")

FPS = 24
DURATION = 14.0  # seconds
TOTAL_FRAMES = int(FPS * DURATION)


def smoothstep(a: float, b: float, x: float) -> float:
    if x <= a:
        return 0.0
    if x >= b:
        return 1.0
    t = (x - a) / (b - a)
    return t * t * (3.0 - 2.0 * t)


def progress_for_time(t: float) -> float:
    """Choreographed scroll curve with calm reading holds on all 4 acts."""
    # Act 0 hold [0..2.7], glide to Act 1 [2.7..3.6], hold [3.6..6.1],
    # glide to Act 2 [6.1..7.0], hold [7.0..9.6], glide to Act 3 [9.6..10.5], hold [10.5..14.0]
    p0 = 0.02
    p1 = 0.375
    p2 = 0.625
    p3 = 0.92
    if t < 2.7:
        return p0
    if t < 3.6:
        return p0 + (p1 - p0) * smoothstep(2.7, 3.6, t)
    if t < 6.1:
        return p1
    if t < 7.0:
        return p1 + (p2 - p1) * smoothstep(6.1, 7.0, t)
    if t < 9.6:
        return p2
    if t < 10.5:
        return p2 + (p3 - p2) * smoothstep(9.6, 10.5, t)
    return p3


def audit_page(page, label: str) -> dict:
    return page.evaluate(
        """(label) => {
          const docW = document.documentElement.scrollWidth;
          const winW = window.innerWidth;
          const imgs = [...document.querySelectorAll('img')].filter(el => el.offsetParent !== null);
          const brokenImgs = imgs.filter(i => !i.complete || i.naturalWidth === 0).map(i => i.getAttribute('src'));
          const navLinks = [...document.querySelectorAll('.site-nav a')].filter(el => el.offsetParent !== null);
          const navTops = navLinks.map(a => Math.round(a.getBoundingClientRect().top));
          const navSingleLine = navTops.length === 0 || (Math.max(...navTops) - Math.min(...navTops) <= 4);
          const loadedFonts = [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family);
          const h1 = document.querySelector('h1');
          const h1Style = h1 ? getComputedStyle(h1) : null;
          return {
            label,
            viewport: { w: winW, h: window.innerHeight },
            scrollWidth: docW,
            overflowX: docW > winW + 1,
            visibleImages: imgs.length,
            brokenImgs,
            navSingleLine,
            loadedFonts: [...new Set(loadedFonts)],
            h1Visible: h1 ? getComputedStyle(h1.closest('.film-act') || h1).opacity : null,
            h1Font: h1Style ? h1Style.fontFamily : null,
          };
        }""",
        label,
    )


def seek_video(page, seconds: float):
    page.evaluate(
        """(sec) => new Promise((resolve) => {
          const v = document.getElementById('hero-video');
          if (!v || v.readyState < 1) return resolve(false);
          v.pause();
          const clamped = Math.max(0, Math.min((v.duration || 8) - 0.05, sec));
          const done = () => { v.classList.add('is-ready'); resolve(true); };
          v.addEventListener('seeked', done, { once: true });
          v.currentTime = clamped;
          setTimeout(done, 1500);
        })""",
        seconds,
    )
    page.wait_for_timeout(120)


def main():
    SHOTS_DIR.mkdir(parents=True, exist_ok=True)
    record_only = "--skip-reel" in sys.argv
    console_errors = []
    failed_requests = []
    audits = []

    chrome_exe = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
    launch_kwargs = {"headless": True}
    if Path(chrome_exe).exists():
        # System Chrome supports native H.264 MP4 decoding inside <video>!
        launch_kwargs["executable_path"] = chrome_exe

    with sync_playwright() as p:
        browser = p.chromium.launch(**launch_kwargs)

        # ---- 1. DESKTOP (1440x900) ----
        ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
        page = ctx.new_page()
        page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
        page.on("response", lambda r: failed_requests.append(f"{r.status} {r.url}") if r.status >= 400 else None)

        page.goto(BASE_URL, wait_until="networkidle", timeout=45000)
        page.evaluate("() => document.fonts.ready")
        page.wait_for_timeout(900)

        # Wait briefly for video metadata
        page.evaluate("() => new Promise(r => { const v = document.getElementById('hero-video'); if (!v || v.readyState >= 2) return r(); v.addEventListener('loadeddata', r, {once:true}); setTimeout(r, 3500); })")

        # Act 1 (Spring hydrangeas — video frame near spring start)
        page.evaluate("() => window.__setFilmProgress(0)")
        seek_video(page, 0.08)
        page.screenshot(path=str(SHOTS_DIR / "01-hero-act1-desktop.png"))
        audits.append(audit_page(page, "desktop-hero-act1"))

        # Act 2 (Late Spring / Summer)
        page.evaluate("() => window.__setFilmProgress(0.375)")
        seek_video(page, 1.4)
        page.screenshot(path=str(SHOTS_DIR / "02-hero-act2-summer.png"))

        # Act 3 (Golden Autumn)
        page.evaluate("() => window.__setFilmProgress(0.625)")
        seek_video(page, 3.6)
        page.screenshot(path=str(SHOTS_DIR / "03-hero-act3-autumn.png"))

        # Act 4 (Frosted Winter — late carriage frost frames)
        page.evaluate("() => window.__setFilmProgress(0.92)")
        seek_video(page, 7.25)
        page.screenshot(path=str(SHOTS_DIR / "04-hero-act4-winter.png"))

        # Scrolled below fold: Lead story (align neatly below sticky 68px header)
        page.evaluate("() => window.scrollTo(0, document.getElementById('featured').offsetTop - 68)")
        page.wait_for_timeout(450)
        page.screenshot(path=str(SHOTS_DIR / "05-lead-story-desktop.png"))

        # Four seasons cinematography study (switch to Autumn plate for rich visual contrast!)
        page.evaluate("() => window.scrollTo(0, document.getElementById('seasons').offsetTop - 68)")
        page.locator('.plate-controls [data-plate="autumn"]').click()
        page.wait_for_timeout(550)
        page.screenshot(path=str(SHOTS_DIR / "06-seasons-study-desktop.png"))

        # Journal archive (Notion-synced rows — full heading + filter toolbar visible)
        page.evaluate("() => window.scrollTo(0, document.getElementById('journal').offsetTop - 68)")
        page.wait_for_timeout(600)
        page.screenshot(path=str(SHOTS_DIR / "07-journal-archive-desktop.png"))
        audits.append(audit_page(page, "desktop-journal"))

        # Workbench section
        page.evaluate("() => window.scrollTo(0, document.getElementById('workbench').offsetTop - 68)")
        page.wait_for_timeout(450)
        page.screenshot(path=str(SHOTS_DIR / "08-workbench-desktop.png"))

        # Test clicking lead article -> Article reader view
        page.goto(f"{BASE_URL}/journal/ai-office-is-now-live-floral-express", wait_until="networkidle", timeout=30000)
        page.evaluate("() => document.fonts.ready")
        page.wait_for_timeout(600)
        page.screenshot(path=str(SHOTS_DIR / "09-article-reader-desktop.png"))
        audits.append(audit_page(page, "desktop-article-reader"))
        ctx.close()

        # ---- 2. MOBILE (390x844) ----
        mctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        mpage = mctx.new_page()
        mpage.goto(BASE_URL, wait_until="networkidle", timeout=45000)
        mpage.evaluate("() => document.fonts.ready")
        mpage.wait_for_timeout(700)
        seek_video(mpage, 0.25)
        mpage.evaluate("() => window.__setFilmProgress(0)")
        mpage.screenshot(path=str(SHOTS_DIR / "10-mobile-hero.png"))
        audits.append(audit_page(mpage, "mobile-hero"))

        mpage.evaluate("() => window.scrollTo(0, document.getElementById('journal').offsetTop - 68)")
        mpage.wait_for_timeout(500)
        mpage.screenshot(path=str(SHOTS_DIR / "11-mobile-journal.png"))
        audits.append(audit_page(mpage, "mobile-journal"))
        mctx.close()

        # ---- 3. LOCAL WORKBENCH UI (Optional if running) ----
        try:
            wctx = browser.new_context(viewport={"width": 1360, "height": 860}, device_scale_factor=1)
            wpage = wctx.new_page()
            wpage.goto(WB_URL, wait_until="domcontentloaded", timeout=10000)
            wpage.wait_for_selector("#profiles-body tr td strong", timeout=8000)
            wpage.wait_for_timeout(700)
            wpage.screenshot(path=str(SHOTS_DIR / "12-mcp-workbench-ui.png"))
            wctx.close()
        except Exception as e:
            print(f"INFO: Skipped Workbench UI screenshot ({e})")

        # ---- 4. RECORD FRAME-ACCURATE 1080p MP4 SCROLL REEL ----
        if not record_only:
            if TMP_OVERLAY.exists():
                shutil.rmtree(TMP_OVERLAY)
            TMP_OVERLAY.mkdir(parents=True, exist_ok=True)

            rctx = browser.new_context(viewport={"width": 1920, "height": 1080}, device_scale_factor=1)
            rpage = rctx.new_page()
            rpage.goto(f"{BASE_URL}/?reel=1", wait_until="networkidle", timeout=45000)
            rpage.evaluate("() => document.fonts.ready")
            rpage.wait_for_timeout(500)

            # Hide backdrop media & make root transparent so we overlay onto native 1080p Veo 3.1 frames with ZERO quality loss
            rpage.add_style_tag(content="""
              html, body, .film-track, .film-sticky { background: transparent !important; }
              #hero-video, #hero-fallback-img { visibility: hidden !important; opacity: 0 !important; }
              #featured, #seasons, #journal, #workbench, #notes, .site-footer { visibility: hidden !important; }
              .site-header { opacity: 0.92 !important; background: linear-gradient(180deg, rgba(14,18,15,0.38) 0%, transparent 100%) !important; }
            """)
            rpage.wait_for_timeout(200)

            # Cache identical hold frames so rendering 336 frames finishes in seconds!
            last_p = None
            last_bytes = None
            rendered_unique = 0
            for idx in range(TOTAL_FRAMES):
                t = idx / FPS
                prog = round(progress_for_time(t), 4)
                frame_path = TMP_OVERLAY / f"ov_{idx:04d}.png"
                if prog == last_p and last_bytes is not None:
                    frame_path.write_bytes(last_bytes)
                else:
                    rpage.evaluate("(p) => window.__setFilmProgress(p)", prog)
                    data = rpage.screenshot(omit_background=True, type="png")
                    frame_path.write_bytes(data)
                    last_p = prog
                    last_bytes = data
                    rendered_unique += 1
            rctx.close()
            print(f"Rendered {TOTAL_FRAMES} overlay frames ({rendered_unique} unique).")

            # Composite over full native 1920x1080 Veo 3.1 video stretched gently to 14.0s (spring -> autumn -> winter synced!)
            src_veo = MEDIA_RAW / "floral-train-veo31.mp4"
            out_mp4 = MEDIA_STAGE / "floral-express-showcase.mp4"
            ratio = DURATION / 7.833333
            cmd_mp4 = [
                "ffmpeg", "-y", "-v", "error",
                "-i", str(src_veo),
                "-framerate", str(FPS),
                "-i", str(TMP_OVERLAY / "ov_%04d.png"),
                "-filter_complex",
                f"[0:v]setpts={ratio:.5f}*PTS,fps={FPS},scale=1920:1080:flags=lanczos,trim=duration={DURATION},setpts=PTS-STARTPTS[bg];"
                f"[1:v]format=rgba,trim=duration={DURATION},setpts=PTS-STARTPTS[ov];"
                f"[bg][ov]overlay=0:0:shortest=1,format=yuv420p[v]",
                "-map", "[v]", "-an",
                "-c:v", "libx264", "-preset", "medium", "-crf", "22",
                "-profile:v", "high", "-level", "4.1",
                "-movflags", "+faststart",
                str(out_mp4),
            ]
            subprocess.run(cmd_mp4, check=True)
            print(f"Saved showcase MP4: {out_mp4} ({out_mp4.stat().st_size} bytes)")

            # Also build a crisp lightweight animated GIF preview (560x315 @ 6fps, ~3.5MB) for fast GitHub README playback!
            out_gif = SHOTS_DIR / "floral-express-preview.gif"
            cmd_gif = [
                "ffmpeg", "-y", "-v", "error",
                "-i", str(out_mp4),
                "-vf", "fps=6,scale=560:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=64:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3",
                str(out_gif),
            ]
            subprocess.run(cmd_gif, check=True)
            print(f"Saved README GIF: {out_gif} ({out_gif.stat().st_size} bytes)")

            shutil.rmtree(TMP_OVERLAY, ignore_errors=True)

        browser.close()

    report = {
        "audits": audits,
        "consoleErrors": console_errors,
        "failedRequests": failed_requests,
    }
    print("=== QA REPORT ===")
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
