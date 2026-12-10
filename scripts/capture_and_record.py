#!/usr/bin/env python3
"""
Automated interactive QA + desktop/mobile visual capture for HaizhuAI 2.0 (iOS 26 Liquid Glass).
Also verifies legacy seasonal slugs redirect/resolve cleanly and optionally triggers 60fps reel checks.
"""

import json
import os
import subprocess
import sys
import time
import urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SHOTS_DIR = ROOT / "docs" / "screenshots"
BASE_URL = os.environ.get("PREVIEW_URL", "http://127.0.0.1:8788")
CHROME_EXE = r"C:\Program Files\Google\Chrome\Application\chrome.exe"


def wait_server(url: str, timeout: float = 15.0) -> bool:
    t0 = time.time()
    while time.time() - t0 < timeout:
        try:
            with urllib.request.urlopen(url, timeout=2) as r:
                if r.status == 200:
                    return True
        except Exception:
            time.sleep(0.25)
    return False


def audit_viewport(page, label: str) -> dict:
    return page.evaluate(
        """(label) => {
          const docW = document.documentElement.scrollWidth;
          const winW = window.innerWidth;
          const navItems = [...document.querySelectorAll('#glass-nav .nav-links a, #glass-nav .brand-lockup, #glass-nav .nav-right > button, #glass-nav .nav-right > a')]
            .filter(el => {
              const s = getComputedStyle(el);
              return s.display !== 'none' && s.visibility !== 'hidden' && el.getBoundingClientRect().width > 0;
            });
          const mids = navItems.map(el => {
            const r = el.getBoundingClientRect();
            return Math.round(r.top + r.height / 2);
          });
          const navSingleLine = mids.length === 0 || (Math.max(...mids) - Math.min(...mids) <= 8);
          const navRect = document.getElementById('glass-nav')?.getBoundingClientRect();
          const h1 = document.querySelector('h1');
          const bg = getComputedStyle(document.body).backgroundColor;
          return {
            label,
            viewport: { w: winW, h: window.innerHeight },
            scrollWidth: docW,
            overflowX: docW > winW + 1,
            navSingleLine,
            navHeight: navRect ? Math.round(navRect.height) : null,
            bodyBg: bg,
            h1Text: h1 ? h1.textContent.replace(/\\s+/g, ' ').trim() : null,
          };
        }""",
        label,
    )


def seek_hero_video(page, sec: float = 1.6):
    page.evaluate(
        """(sec) => new Promise((resolve) => {
          const v = document.getElementById('hero-video');
          if (!v || v.readyState < 1) return resolve(false);
          v.pause();
          const clamped = Math.max(0, Math.min((v.duration || 8) - 0.1, sec));
          const done = () => { v.classList.add('is-ready'); resolve(true); };
          v.addEventListener('seeked', done, { once: true });
          v.currentTime = clamped;
          setTimeout(done, 1500);
        })""",
        sec,
    )
    page.wait_for_timeout(150)


def main():
    SHOTS_DIR.mkdir(parents=True, exist_ok=True)
    server = None
    started_here = False
    if BASE_URL.startswith("http://127.0.0.1:") and not wait_server(BASE_URL + "/api/meta", 1.2):
        server = subprocess.Popen(
            ["node", str(ROOT / "scripts" / "local_preview.mjs")],
            cwd=str(ROOT),
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        started_here = True
        if not wait_server(BASE_URL + "/api/meta", 15.0):
            server.terminate()
            print("ERROR: local_preview.mjs failed to start")
            sys.exit(1)

    console_errors = []
    failed_requests = []
    audits = []
    checks = {}

    launch_kwargs = {"headless": True, "args": ["--disable-gpu-sandbox", "--autoplay-policy=no-user-gesture-required"]}
    if Path(CHROME_EXE).exists():
        launch_kwargs["executable_path"] = CHROME_EXE

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(**launch_kwargs)

            # -------- 1. DESKTOP (1440x900) --------
            ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
            page = ctx.new_page()
            page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: console_errors.append(str(e)))
            page.on("response", lambda r: failed_requests.append(f"{r.status} {r.url}") if r.status >= 400 and "favicon" not in r.url else None)

            page.goto(BASE_URL, wait_until="networkidle", timeout=45000)
            page.evaluate("() => document.fonts.ready")
            page.wait_for_timeout(650)
            page.evaluate("() => new Promise(r => { const v = document.getElementById('hero-video'); if (!v || v.readyState >= 2) return r(); v.addEventListener('loadeddata', r, {once:true}); setTimeout(r, 3000); })")
            seek_hero_video(page, 2.2)

            audits.append(audit_viewport(page, "desktop-hero"))
            page.screenshot(path=str(SHOTS_DIR / "01-hero-desktop.png"))

            # Verify hero video loaded
            checks["heroVideoReady"] = page.evaluate("() => { const v = document.getElementById('hero-video'); return v ? { readyState: v.readyState, w: v.videoWidth, h: v.videoHeight, dur: Number((v.duration||0).toFixed(2)), opacity: getComputedStyle(v).opacity, src: v.currentSrc } : null; }")

            # Band 2: Today briefing + Audio Deck (before toggling backdrop toast)
            page.evaluate("() => { const el = document.getElementById('today'); window.scrollTo(0, el.offsetTop - 8); }")
            page.wait_for_timeout(450)
            page.screenshot(path=str(SHOTS_DIR / "02-today-desktop.png"))
            checks["todayCardCount"] = page.locator("#today-grid .today-hero-card, #today-grid .today-side-card, #today-grid article").count()

            # Test backdrop scene switcher (waves <-> optics)
            page.locator("#bg-scene-btn").click()
            page.wait_for_timeout(260)
            switched_label = page.locator("#bg-scene-label").text_content()
            page.locator("#bg-scene-btn").click()
            page.wait_for_timeout(350)
            seek_hero_video(page, 2.2)
            checks["backdropSwitch"] = {"toggledTo": switched_label, "restoredTo": page.locator("#bg-scene-label").text_content()}

            # Band 3: Pure 3x2 Checkerboard
            page.evaluate("() => { const el = document.getElementById('motion'); window.scrollTo(0, el.offsetTop - 8); }")
            page.wait_for_timeout(450)
            page.screenshot(path=str(SHOTS_DIR / "03-motion-checkerboard-desktop.png"))

            # Test switch sync across hero + motion demo
            sw_demo = page.locator("#motion-live-grid [data-sound-switch]")
            sw_before = sw_demo.get_attribute("aria-checked")
            sw_demo.click()
            page.wait_for_timeout(160)
            sw_after = sw_demo.get_attribute("aria-checked")
            hero_sw_after = page.locator("#hero [data-sound-switch]").get_attribute("aria-checked")
            sw_demo.click()  # restore ON
            page.wait_for_timeout(120)
            checks["switchSync"] = {"before": sw_before, "after": sw_after, "heroSynced": sw_after == hero_sw_after}

            # Test 60fps Video mode tab toggle then back to live
            page.locator("[data-motion-mode='video']").click()
            page.wait_for_timeout(300)
            vid_visible = page.locator("#motion-video-wrap").is_visible()
            page.locator("[data-motion-mode='live']").click()
            page.wait_for_timeout(220)
            checks["motionVideoToggleVisible"] = vid_visible

            # Test Physics Lab: drag gap slider below 6px to verify .is-bridged SVG liquid cohesion!
            lab_el = page.locator(".physics-lab")
            lab_el.scroll_into_view_if_needed()
            page.wait_for_timeout(350)
            gap_track = page.locator("[data-ios-slider='gap'] .ios-slider-track")
            box = gap_track.bounding_box()
            if box:
                page.mouse.move(box["x"] + box["width"] * 0.58, box["y"] + box["height"] / 2)
                page.mouse.down()
                page.mouse.move(box["x"] + box["width"] * 0.14, box["y"] + box["height"] / 2, steps=8)
                page.mouse.up()
                page.wait_for_timeout(250)
            checks["gapBridged"] = page.evaluate("() => ({ bridged: document.getElementById('goo-stage')?.classList.contains('is-bridged'), label: document.getElementById('gap-status-label')?.textContent?.trim() })")
            page.screenshot(path=str(SHOTS_DIR / "04-physics-lab-desktop.png"))

            # Band 4: Article Library + Segmented Tabs + Pinch-out Search
            page.mouse.move(4, 4)
            page.evaluate("() => { const el = document.getElementById('library'); window.scrollTo(0, el.offsetTop - 8); }")
            page.wait_for_timeout(450)
            initial_cards = page.locator("#article-grid article, #article-grid .article-card").count()
            page.screenshot(path=str(SHOTS_DIR / "05-library-desktop.png"))

            # Test segmented category filter
            page.locator("[data-ios-seg='category'] [data-cat='Design Craft']").click()
            page.wait_for_timeout(250)
            dc_cards = page.locator("#article-grid article, #article-grid .article-card").count()
            page.locator("[data-ios-seg='category'] [data-cat='All']").click()
            page.wait_for_timeout(220)

            # Test pinch-out search × toggle
            lib_input = page.locator("#library-search-input")
            lib_input.fill("Qwen")
            page.wait_for_timeout(220)
            lib_has_val = page.locator("[data-ios-search='library']").evaluate("el => el.classList.contains('has-value')")
            qwen_cards = page.locator("#article-grid article, #article-grid .article-card").count()
            page.locator("[data-ios-search='library'] .ios-search-clear").click()
            page.wait_for_timeout(200)
            checks["libraryFilter"] = {
                "allCount": initial_cards,
                "designCraftCount": dc_cards,
                "searchHasPinchX": lib_has_val,
                "qwenCount": qwen_cards,
            }

            # Band 5: iOS Settings MCP Studio + simulate sealed trace on studio-video-a
            page.evaluate("() => { const el = document.getElementById('studio'); window.scrollTo(0, el.offsetTop - 8); }")
            page.wait_for_timeout(400)
            page.locator(".ios-row[data-alias='studio-video-a']").click()
            page.wait_for_timeout(160)
            page.locator("#sim-trace-btn").click()
            page.wait_for_timeout(1850)
            checks["mcpTrace"] = {
                "status": page.locator("#trace-status").text_content(),
                "activeSteps": page.locator("#trace-stepper .step-item.is-done, #trace-stepper .step-item.is-active").count(),
            }
            page.screenshot(path=str(SHOTS_DIR / "06-studio-desktop.png"))

            # Spotlight Dialog (Ctrl+K)
            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(250)
            page.keyboard.press("Control+k")
            page.wait_for_timeout(250)
            spot_open = page.locator("#spotlight-dialog").evaluate("d => d.open")
            page.locator("#spotlight-input").fill("Agent")
            page.wait_for_timeout(450)
            spot_results = page.locator("#spotlight-results [role='option'], #spotlight-results button, #spotlight-results a").count()
            spot_has_x = page.locator("[data-ios-search='spotlight']").evaluate("el => el.classList.contains('has-value')")
            spot_x_box = page.locator("[data-ios-search='spotlight'] .ios-search-clear").bounding_box()
            page.screenshot(path=str(SHOTS_DIR / "08-spotlight-desktop.png"))
            page.keyboard.press("Escape")
            page.wait_for_timeout(180)
            checks["spotlight"] = {"open": spot_open, "results": spot_results, "pinchX": spot_has_x, "clearW": round(spot_x_box["width"]) if spot_x_box else 0}

            # Article Reader (/journal/haizhuai-ios-liquid-glass-redesign)
            page.goto(BASE_URL + "/journal/haizhuai-ios-liquid-glass-redesign", wait_until="networkidle", timeout=30000)
            page.wait_for_timeout(550)
            page.evaluate("window.scrollTo(0, 520)")
            page.wait_for_timeout(350)
            audits.append(audit_viewport(page, "desktop-reader"))
            toc_count = page.locator("#art-toc-list a").count()
            dock_vis = page.locator("#reading-dock").is_visible()
            page.screenshot(path=str(SHOTS_DIR / "07-reader-desktop.png"))
            checks["reader"] = {
                "title": page.locator("#art-title").text_content(),
                "tocCount": toc_count,
                "readingDockVisible": dock_vis,
            }

            # Legacy slugs check
            legacy = {}
            for slug in ["ai-office-is-now-live-floral-express", "haizhuai-is-now-live-floral-express"]:
                resp = page.goto(f"{BASE_URL}/journal/{slug}", wait_until="networkidle", timeout=25000)
                page.wait_for_timeout(300)
                legacy[slug] = {
                    "status": resp.status if resp else None,
                    "title": (page.locator("#art-title").text_content() or "")[:40],
                }
            checks["legacySlugs"] = legacy
            ctx.close()

            # -------- 2. MOBILE (390x844 @2x) --------
            mctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
            mpage = mctx.new_page()
            mpage.on("console", lambda m: console_errors.append("[mobile] " + m.text) if m.type == "error" else None)
            mpage.goto(BASE_URL, wait_until="networkidle", timeout=45000)
            mpage.evaluate("() => document.fonts.ready")
            mpage.wait_for_timeout(600)
            seek_hero_video(mpage, 2.2)
            audits.append(audit_viewport(mpage, "mobile-hero"))
            mpage.screenshot(path=str(SHOTS_DIR / "09-mobile-hero.png"))

            mpage.evaluate("() => { const el = document.getElementById('library'); window.scrollTo(0, el.offsetTop - 8); }")
            mpage.wait_for_timeout(450)
            audits.append(audit_viewport(mpage, "mobile-library"))
            mpage.screenshot(path=str(SHOTS_DIR / "10-mobile-library.png"))
            mctx.close()

            browser.close()
    finally:
        if started_here and server is not None:
            server.terminate()
            try:
                server.wait(timeout=5)
            except Exception:
                server.kill()

    report = {
        "ok": len(console_errors) == 0 and len(failed_requests) == 0 and all(not a["overflowX"] for a in audits),
        "consoleErrors": console_errors,
        "failedRequests": failed_requests,
        "audits": audits,
        "checks": checks,
    }
    print(json.dumps(report, ensure_ascii=False, indent=2))
    if not report["ok"]:
        sys.exit(1)


if __name__ == "__main__":
    main()
