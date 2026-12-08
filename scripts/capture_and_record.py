#!/usr/bin/env python3
"""
Automated interactive QA + visual capture + 1080p MP4 showcase recorder for HaizhuAI Floral Express.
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

FPS = 24
DURATION = 14.0
TOTAL_FRAMES = int(FPS * DURATION)


def smoothstep(a: float, b: float, x: float) -> float:
    if x <= a:
        return 0.0
    if x >= b:
        return 1.0
    t = (x - a) / (b - a)
    return t * t * (3.0 - 2.0 * t)


def progress_for_time(t: float) -> float:
    p0, p1, p2, p3 = 0.02, 0.375, 0.625, 0.92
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
          const navLinks = [...document.querySelectorAll('.site-nav a, .site-nav button')].filter(el => el.offsetParent !== null);
          const navMids = navLinks.map(a => { const r = a.getBoundingClientRect(); return Math.round(r.top + r.height / 2); });
          const navSingleLine = navMids.length === 0 || (Math.max(...navMids) - Math.min(...navMids) <= 6);
          const loadedFonts = [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family);
          const h1 = document.querySelector('h1');
          return {
            label,
            viewport: { w: winW, h: window.innerHeight },
            scrollWidth: docW,
            overflowX: docW > winW + 1,
            navSingleLine,
            loadedFonts: [...new Set(loadedFonts)],
            h1Text: h1 ? h1.textContent.replace(/\\s+/g, ' ').trim() : null,
            h1Opacity: h1 ? getComputedStyle(h1.closest('.film-act') || h1).opacity : null,
            mood: document.documentElement.getAttribute('data-season-mood'),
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
    skip_reel = "--skip-reel" in sys.argv
    console_errors = []
    failed_requests = []
    audits = []
    interactions = {}

    chrome_exe = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
    launch_kwargs = {"headless": True}
    if Path(chrome_exe).exists():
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
        page.wait_for_timeout(1000)
        page.evaluate("() => new Promise(r => { const v = document.getElementById('hero-video'); if (!v || v.readyState >= 2) return r(); v.addEventListener('loadeddata', r, {once:true}); setTimeout(r, 3500); })")

        # Act 1 (Spring — HaizhuAI IS NOW Live)
        page.evaluate("() => window.__setFilmProgress(0)")
        seek_video(page, 0.08)
        page.screenshot(path=str(SHOTS_DIR / "01-hero-act1-desktop.png"))
        audits.append(audit_page(page, "desktop-hero-act1"))

        # Act 2 (Summer)
        page.evaluate("() => window.__setFilmProgress(0.375)")
        seek_video(page, 1.4)
        page.screenshot(path=str(SHOTS_DIR / "02-hero-act2-summer.png"))

        # Act 3 (Autumn)
        page.evaluate("() => window.__setFilmProgress(0.625)")
        seek_video(page, 3.6)
        page.screenshot(path=str(SHOTS_DIR / "03-hero-act3-autumn.png"))

        # Below fold: Lead story
        page.evaluate("() => window.scrollTo(0, document.getElementById('featured').offsetTop - 68)")
        page.wait_for_timeout(650)
        page.screenshot(path=str(SHOTS_DIR / "05-lead-story-desktop.png"))

        # Seasons study — Single plate (Autumn)
        page.evaluate("() => window.scrollTo(0, document.getElementById('seasons').offsetTop - 68)")
        page.locator('#plate-tabs [data-plate="autumn"]').click()
        page.wait_for_timeout(550)
        page.screenshot(path=str(SHOTS_DIR / "06-seasons-study-desktop.png"))

        # Interactive check 1: Before/After Split-Curtain Comparator (Spring vs Winter at 50%)
        page.locator('[data-plate-mode="compare"]').click()
        page.wait_for_timeout(450)
        page.evaluate("() => { const vp = document.getElementById('compare-viewport'); vp.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); }")
        page.wait_for_timeout(200)
        interactions["compareCurtainValue"] = page.locator("#compare-viewport").get_attribute("aria-valuenow")
        page.screenshot(path=str(SHOTS_DIR / "06b-seasons-compare-desktop.png"))

        # Interactive check 2: Switch back to single, test Journal season filter tab & sliding ink bar
        page.locator('[data-plate-mode="single"]').click()
        page.evaluate("() => window.scrollTo(0, document.getElementById('journal').offsetTop - 68)")
        page.wait_for_timeout(650)
        page.screenshot(path=str(SHOTS_DIR / "07-journal-archive-desktop.png"))
        page.locator('#season-tabs [data-season="Autumn"]').click()
        page.wait_for_timeout(450)
        interactions["autumnFilterCount"] = page.locator("#journal-count").text_content()
        page.locator('#season-tabs [data-season="All"]').click()
        page.wait_for_timeout(350)
        audits.append(audit_page(page, "desktop-journal"))

        # Interactive check 3: MCP Workbench Live Trace Simulator (studio-video-a)
        page.evaluate("() => window.scrollTo(0, document.getElementById('workbench').offsetTop - 68)")
        page.wait_for_timeout(400)
        page.locator('.alias-row[data-alias="studio-video-a"]').click()
        page.wait_for_timeout(2300)
        page.evaluate("() => window.scrollTo(0, document.getElementById('workbench').offsetTop - 68)")
        page.mouse.move(40, 40)
        page.wait_for_timeout(250)
        interactions["workbenchTraceLabel"] = page.locator("#trace-step-label").text_content()
        page.screenshot(path=str(SHOTS_DIR / "08-workbench-desktop.png"))

        # Interactive check 4: Global Season Mood switcher
        page.locator("#mood-trigger").click()
        page.locator('[data-set-mood="autumn"]').click()
        page.wait_for_timeout(200)
        interactions["moodLocked"] = page.evaluate("() => document.documentElement.getAttribute('data-season-mood')")
        page.locator("#mood-trigger").click()
        page.locator('[data-set-mood="auto"]').click()
        page.wait_for_timeout(200)

        # Interactive check 5: Global Ctrl+K Command Palette
        page.evaluate("() => window.scrollTo(0, document.getElementById('journal').offsetTop - 68)")
        page.wait_for_timeout(250)
        page.keyboard.press("Control+k")
        page.wait_for_timeout(350)
        interactions["cmdPaletteOpen"] = page.evaluate("() => document.getElementById('cmd-dialog').open")
        page.screenshot(path=str(SHOTS_DIR / "13-command-palette-desktop.png"))
        page.keyboard.press("Escape")
        page.wait_for_timeout(200)

        # Article Reader view (/journal/haizhuai-is-now-live-floral-express) with sticky TOC
        page.goto(f"{BASE_URL}/journal/haizhuai-is-now-live-floral-express", wait_until="networkidle", timeout=30000)
        page.evaluate("() => document.fonts.ready")
        page.wait_for_timeout(600)
        interactions["articleTocCount"] = page.locator("#art-toc-list a").count()
        page.screenshot(path=str(SHOTS_DIR / "09-article-reader-desktop.png"))
        audits.append(audit_page(page, "desktop-article-reader"))

        # Also verify legacy slug alias redirects seamlessly
        page.goto(f"{BASE_URL}/journal/ai-office-is-now-live-floral-express", wait_until="networkidle", timeout=20000)
        page.wait_for_timeout(300)
        interactions["legacySlugTitle"] = page.locator("#art-title").text_content()
        ctx.close()

        # ---- 2. MOBILE (390x844) ----
        mctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        mpage = mctx.new_page()
        mpage.goto(BASE_URL, wait_until="networkidle", timeout=45000)
        mpage.evaluate("() => document.fonts.ready")
        mpage.wait_for_timeout(800)
        seek_video(mpage, 0.08)
        mpage.evaluate("() => window.__setFilmProgress(0)")
        mpage.screenshot(path=str(SHOTS_DIR / "10-mobile-hero.png"))
        audits.append(audit_page(mpage, "mobile-hero"))

        mpage.evaluate("() => window.scrollTo(0, document.getElementById('journal').offsetTop - 68)")
        mpage.wait_for_timeout(600)
        mpage.screenshot(path=str(SHOTS_DIR / "11-mobile-journal.png"))
        audits.append(audit_page(mpage, "mobile-journal"))
        mctx.close()

        # ---- 3. RE-RECORD 1080p MP4 SCROLL REEL WITH HaizhuAI BRAND ----
        if not skip_reel:
            if TMP_OVERLAY.exists():
                shutil.rmtree(TMP_OVERLAY)
            TMP_OVERLAY.mkdir(parents=True, exist_ok=True)

            rctx = browser.new_context(viewport={"width": 1920, "height": 1080}, device_scale_factor=1)
            rpage = rctx.new_page()
            rpage.goto(f"{BASE_URL}/?reel=1", wait_until="networkidle", timeout=45000)
            rpage.evaluate("() => document.fonts.ready")
            rpage.wait_for_timeout(950)

            rpage.add_style_tag(content="""
              html, body, .film-track, .film-sticky { background: transparent !important; }
              #hero-video, #hero-fallback-img { visibility: hidden !important; opacity: 0 !important; }
              #featured, #seasons, #journal, #workbench, #notes, .site-footer { visibility: hidden !important; }
              .site-header { opacity: 0.94 !important; background: linear-gradient(180deg, rgba(14,18,15,0.4) 0%, transparent 100%) !important; }
              .hero-title { animation: none !important; }
            """)
            rpage.wait_for_timeout(200)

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

            src_veo = MEDIA_RAW / "floral-train-veo31.mp4"
            out_mp4 = MEDIA_STAGE / "floral-express-showcase.mp4"
            ratio = DURATION / 7.833333
            subprocess.run([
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
            ], check=True)
            print(f"Saved showcase MP4: {out_mp4} ({out_mp4.stat().st_size} bytes)")

            # Extract crisp unclipped 16:9 frosted-winter frame for Act IV screenshot
            subprocess.run([
                "ffmpeg", "-y", "-v", "error",
                "-ss", "12.6",
                "-i", str(out_mp4),
                "-frames:v", "1",
                "-vf", "scale=1440:810:flags=lanczos",
                str(SHOTS_DIR / "04-hero-act4-winter.png"),
            ], check=True)

            # Compact animated GIF (<5 MB) for instant GitHub README inline playback
            out_gif = SHOTS_DIR / "floral-express-preview.gif"
            subprocess.run([
                "ffmpeg", "-y", "-v", "error",
                "-i", str(out_mp4),
                "-vf", "fps=5,scale=480:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=64:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3",
                str(out_gif),
            ], check=True)
            print(f"Saved README GIF: {out_gif} ({out_gif.stat().st_size} bytes)")

            shutil.rmtree(TMP_OVERLAY, ignore_errors=True)

        browser.close()

    print("=== QA REPORT ===")
    print(json.dumps({
        "audits": audits,
        "interactions": interactions,
        "consoleErrors": console_errors,
        "failedRequests": failed_requests,
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
