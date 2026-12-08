---
version: "alpha"
name: "HaizhuAI — iOS Liquid Glass AI Journal & SaaS"
description: "Pure-light Apple iOS 26 Liquid Glass design and spring-physics specification for HaizhuAI, an AI news, open-source agent guide, and private media studio platform. Strictly eliminates dark neon glows, gridlines, crosshairs, and technical telemetry."
colors:
  primary: "#3291FF"
  primaryHover: "#0071E3"
  primaryDeep: "#0C35C0"
  lensRimCyan: "#5AC8FA"
  systemGreen: "#34C759"
  canvas: "#FFFFFF"
  surfaceGray: "#EFEFF4"
  surfaceSoft: "#F5F5F7"
  surfaceGlass: "rgba(255, 255, 255, 0.72)"
  inkPrimary: "#1D1D1F"
  inkSecondary: "#5B5B60"
  inkInverse: "#FFFFFF"
  separator: "#D8D8DF"
typography:
  heroWordmark:
    fontFamily: "'-apple-system', 'BlinkMacSystemFont', 'SF Pro Display', 'Inter', 'PingFang SC', sans-serif"
    fontSize: "9.5rem"
    fontWeight: "700"
    lineHeight: "0.9"
    letterSpacing: "-0.045em"
  navbarBrand:
    fontFamily: "'-apple-system', 'BlinkMacSystemFont', 'SF Pro Display', 'Inter', 'PingFang SC', sans-serif"
    fontSize: "1.125rem"
    fontWeight: "600"
    lineHeight: "1.1"
    letterSpacing: "-0.02em"
  heading:
    fontFamily: "'-apple-system', 'BlinkMacSystemFont', 'SF Pro Display', 'Inter', 'PingFang SC', 'Microsoft YaHei UI', sans-serif"
    fontSize: "2rem"
    fontWeight: "600"
    lineHeight: "1.18"
    letterSpacing: "-0.028em"
  body:
    fontFamily: "'-apple-system', 'BlinkMacSystemFont', 'SF Pro Text', 'Inter', 'PingFang SC', 'Microsoft YaHei UI', sans-serif"
    fontSize: "1rem"
    fontWeight: "400"
    lineHeight: "1.65"
    letterSpacing: "-0.005em"
  small:
    fontFamily: "'-apple-system', 'BlinkMacSystemFont', 'SF Pro Text', 'Inter', 'PingFang SC', 'Microsoft YaHei UI', sans-serif"
    fontSize: "0.875rem"
    fontWeight: "500"
    lineHeight: "1.4"
    letterSpacing: "-0.004em"
rounded:
  none: "0px"
  media: "20px"
  sheet: "28px"
  pill: "999px"
spacing:
  minPillGap: "8px"
  xs: "8px"
  sm: "16px"
  md: "24px"
  lg: "48px"
  xl: "80px"
  xxl: "112px"
components:
  glassButtonBlue:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.inkInverse}"
    typography: "{typography.small}"
    rounded: "{rounded.pill}"
    height: "48px"
    padding: "0px 28px"
  glassButtonBlueHover:
    backgroundColor: "{colors.primaryHover}"
    textColor: "{colors.inkInverse}"
    typography: "{typography.small}"
    rounded: "{rounded.pill}"
    height: "48px"
    padding: "0px 28px"
  glassButtonWhite:
    backgroundColor: "{colors.surfaceGlass}"
    textColor: "{colors.inkPrimary}"
    typography: "{typography.small}"
    rounded: "{rounded.pill}"
    height: "40px"
    padding: "0px 22px"
  glassButtonCompact:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.inkPrimary}"
    typography: "{typography.small}"
    rounded: "{rounded.pill}"
    height: "32px"
    padding: "0px 14px"
  posterHeroDisplay:
    backgroundColor: "{colors.surfaceSoft}"
    textColor: "{colors.primaryDeep}"
    typography: "{typography.heroWordmark}"
    rounded: "{rounded.none}"
  checkerTileLight:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.inkPrimary}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
  checkerTileGray:
    backgroundColor: "{colors.surfaceGray}"
    textColor: "{colors.inkSecondary}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
  iosSwitchActive:
    backgroundColor: "{colors.systemGreen}"
    textColor: "{colors.inkInverse}"
    rounded: "{rounded.pill}"
    height: "40px"
    width: "76px"
  lensRimHighlight:
    backgroundColor: "{colors.lensRimCyan}"
    rounded: "{rounded.pill}"
    height: "4px"
  insetGroupRow:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.inkPrimary}"
    typography: "{typography.body}"
    rounded: "{rounded.sheet}"
    padding: "16px 24px"
  mediaThumbnail:
    backgroundColor: "{colors.surfaceGray}"
    rounded: "{rounded.media}"
  hairlineSeparator:
    backgroundColor: "{colors.separator}"
    height: "1px"
---

## Overview

HaizhuAI is an AI newsroom, deep engineering guide library, and private MCP media studio built around Apple's iOS 26 **Liquid Glass** restraint principles (referencing `@VaneAILab`'s pure-light numeric workflow: *give a reference, write feelings as numbers, state clearly what to delete, inspect keyframes first, iterate with short feedback*).

Every decorative cliché is removed by default: **no dark backgrounds, no neon glows, no graph-paper gridlines, no corner crosshairs, no fake technical readouts (`STRETCH 116%`, `GAP 0PX`), and no colored stripes behind glass controls.**

## Colors

Strictly pure light alternation anchored by crisp iOS system accents:

- **Pure White (`#FFFFFF`)** and **iOS System Light Gray (`#EFEFF4`)**: Alternate across section bands and inside the signature 2×3 Liquid Glass motion checkerboard so floating translucent glass casts clean, natural cool-gray diffusion shadows without dark neon noise.
- **Studio Off-White (`#F5F5F7`)**: Subtle ambient backdrop for the opening hero stage housing the looping light-mode optical glass video.
- **Apple System Blue (`#3291FF` / hover `#0071E3`)**: Primary interactive Liquid Glass buttons, slider active track, active focus rings, and text insertion caret.
- **Hero Display Cobalt (`#0C35C0`)**: High-impact architectural background wordmark `HaizhuAI` refracted directly behind real interactive floating Liquid Glass controls.
- **Lens Caustic Rim (`#5AC8FA`)**: Optical cyan edge highlight visible strictly inside the pressed magnifying slider lens and blue glass inner bevel.
- **iOS System Green (`#34C759`)**: Reserved strictly for active `Switch` toggles and `✓ Done / Saved / Synced` confirmation icons.
- **Primary Ink (`#1D1D1F`) & Secondary Ink (`#5B5B60`)**: Exceeds WCAG AA contrast (`16.7:1` and `5.8:1` on `#EFEFF4`, `6.7:1` on `#FFFFFF`).

## Typography

A single versatile Apple / Swiss neo-grotesk font system (`-apple-system`, `SF Pro Display / Text`, `Inter`, `PingFang SC`, `Microsoft YaHei UI`) paired with `font-variant-numeric: tabular-nums` for dates, issue indices, and reading durations. Monospace (`ui-monospace, SFMono-Regular`) is restricted exclusively to fenced technical code blocks and raw JSON-RPC trace sheets inside developer views.

Below the hero display lockup and floating navbar wordmark, every element locks onto strictly three body scales:

1. **Heading (`2rem` / `32px`)** — section `<h2>` titles and featured briefing headlines.
2. **Body (`1rem` / `16px`)** — all prose, summaries, article paragraphs, and lists at one uniform scale (`max-width: 65ch` in the reader).
3. **Small (`0.875rem` / `14px`)** — nav items, control labels, dates, read durations, and captions (`>= 13px` everywhere above the fold).

## Layout

- **Strict 3-Tier Control Heights**: Every interactive pill control locks to **`32px`**, **`40px`**, or **`48px`**.
- **Minimum Glass Separation (`>= 8px`)**: Adjacent independent glass pills maintain at least `8px` spacing so they read as distinct tactile objects. Gaps `< 6px` occur exclusively inside the intentional SVG liquid-cohesion demonstration lab.
- **Max Content Width**: `1160px` centered container with generous whitespace around single centered controls inside the 2×3 checkerboard (`aspect-ratio: 3 / 2` per tile, matching `1080×720` reference proportions).

## Elevation & Depth

Convex Liquid Glass achieves physical depth solely through specular inner rim lighting, translucent backdrop refraction, and soft diffused shadows — never muddy drop shadows or dark borders:

- **White Convex Glass**: `background: linear-gradient(180deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.72) 100%)`, `backdrop-filter: blur(20px) saturate(185%)`, inner top specular `inset 0 1.5px 1px rgba(255,255,255,0.98)`, subtle bottom cool bevel `inset 0 -1.5px 2px rgba(15,23,42,0.08)`, ambient shadow `0 10px 28px rgba(15,23,42,0.08), 0 2px 6px rgba(15,23,42,0.05)`.
- **Blue Convex Glass (`#3291FF`)**: Vertical luminous gradient `#4FA8FF → #2484FF`, inner bright rim `inset 0 1.5px 1.5px rgba(255,255,255,0.62)`, soft cyan underside glow `0 12px 28px rgba(50,145,255,0.32)`.

## Shapes

- **Pills & Interactive Controls**: `999px` full capsule geometry.
- **Inset iOS Grouped Sheets**: `28px` continuous corner feel.
- **Editorial Photography Thumbnails**: `20px` clean rounded corners.
- **2×3 Motion Checkerboard Tiles**: Sharp `0px` seam between alternating `#FFFFFF` and `#EFEFF4` planes for maximum calm gallery contrast.

## Motion & Micro-interaction

Exact numerical second-order spring physics simulated per `requestAnimationFrame` (`dt` clamped to `<= 0.032s`):

- **Press Spring**: angular frequency `ω = 16 rad/s`, damping ratio `ζ = 0.6` (snappy tactile depression and clean settle).
- **Anisotropic Dual-Frequency Hover Spring** (liquid feel instead of stiff rubber):
  - **X-axis**: `ω = 17 rad/s`, `ζ = 0.42`
  - **Y-axis**: `ω = 12 rad/s`, `ζ = 0.34`
- **One Component, One Verb**:
  - `Button`: press down (`按下去`)
  - `Action`: morph back (`融回去`, e.g. `Save` → `✓ Done`)
  - `Tabs`: glide across (`滑过去`, velocity-coupled horizontal stretch)
  - `Switch`: flip over (`翻过去`, luminous glass sphere thumb)
  - `Slider`: magnify into optical lens (`放大成透镜`, refracting blue bar with cyan rim)
  - `Search`: pinch out clear button (`捏出清除`, detached circular `×` at `10px` gap)
- **CSS Transition Hygiene**: Explicit properties only (never `transition: all`). Full fallback under `@media (prefers-reduced-motion: reduce)`.

## Voice & Content Strategy

Crisp, direct, reader-first Chinese and English copy fit for an independent AI newsroom. Lead every heading with concrete value. Zero eyebrow kickers, zero decorative chips, zero em-dashes in generated UI copy.

## Components

- **Floating Glass Navigation Pill**: Centered `48px` translucent capsule (`HaizhuAI` + 4 links + Spotlight Search + `32px` blue primary action).
- **Interactive 2×3 Liquid Glass Checkerboard**: Six alternating `#FFFFFF` / `#EFEFF4` showcase cells, each containing exactly one centered native iOS control performing one verb.
- **Anisotropic Spring & Spacing Lab**: Interactive comparison of uniform vs X/Y dual-frequency springs, plus draggable `Copy` / `Share` pill spacing showing separation at `>= 8px` and smooth-min liquid bridging at `< 6px`.
- **iOS Inset Grouped Settings List**: Clean white sheet on `#EFEFF4` displaying sealed `haizhu-media-workbench` MCP profiles with zero exposed keys.
- **Dynamic Floating Reading Dock**: Sticky translucent glass bar at bottom of `/journal/:slug` providing reading progress, live magnifying font-size slider, Web Speech audio briefing, and copy link confirmation.

## Do's and Don'ts

- **Do** keep pure `#FFFFFF` and `#EFEFF4` generously empty around every glass control.
- **Do** preserve `32 / 40 / 48 px` control heights and `>= 8px` gap between independent glass pills.
- **Do** inspect keyframe screenshots before encoding the final 60fps MP4 showcase video.
- **Don't** add dark mode neon grids, corner crosshairs, fake telemetry readouts, diagonal test stripes, or `transition: all`.
- **Don't** attach more than one animation verb to a single control.
