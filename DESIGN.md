---
version: "alpha"
name: "HaizhuAI · Floral Express Journal"
description: "Global dynamic interactive brand stage and Notion-backed minimalist editorial blog for HaizhuAI, anchored by a full-bleed seasonal flower-train film loop."
colors:
  primary: "#1E3A2F"
  primaryHover: "#152B22"
  canvas: "#F8F7F4"
  surface: "#FFFFFF"
  surfaceSubtle: "#F0EFEA"
  stageDark: "#111512"
  inkPrimary: "#141815"
  inkSecondary: "#525852"
  inkInverse: "#F8F7F4"
  hairline: "#E2E1DB"
  accentDoorOchre: "#C79218"
  accentDoorOchreLight: "#E5B842"
typography:
  heroDisplay:
    fontFamily: "'Cormorant Garamond', 'Noto Serif SC', 'Songti SC', Georgia, serif"
    fontSize: "7.5rem"
    fontWeight: "400"
    lineHeight: "0.94"
    letterSpacing: "-0.03em"
  heroSans:
    fontFamily: "'Plus Jakarta Sans', 'PingFang SC', sans-serif"
    fontSize: "6rem"
    fontWeight: "300"
    lineHeight: "0.96"
    letterSpacing: "-0.035em"
  wordmark:
    fontFamily: "'Cormorant Garamond', 'Songti SC', Georgia, serif"
    fontSize: "1.625rem"
    fontWeight: "600"
    lineHeight: "1.1"
    letterSpacing: "-0.02em"
  heading:
    fontFamily: "'Cormorant Garamond', 'Noto Serif SC', 'Songti SC', Georgia, serif"
    fontSize: "2.125rem"
    fontWeight: "500"
    lineHeight: "1.16"
    letterSpacing: "-0.02em"
  body:
    fontFamily: "'Plus Jakarta Sans', 'PingFang SC', 'Microsoft YaHei UI', sans-serif"
    fontSize: "1rem"
    fontWeight: "400"
    lineHeight: "1.7"
    letterSpacing: "0em"
  small:
    fontFamily: "'Plus Jakarta Sans', 'PingFang SC', 'Microsoft YaHei UI', sans-serif"
    fontSize: "0.875rem"
    fontWeight: "400"
    lineHeight: "1.5"
    letterSpacing: "0.005em"
rounded:
  none: "0px"
  pill: "999px"
spacing:
  xs: "0.5rem"
  sm: "1rem"
  md: "1.5rem"
  lg: "3rem"
  xl: "5rem"
  xxl: "8rem"
components:
  primaryButton:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.inkInverse}"
    typography: "{typography.small}"
    rounded: "{rounded.pill}"
    padding: "0.75rem 1.75rem"
  primaryButtonHover:
    backgroundColor: "{colors.primaryHover}"
    textColor: "{colors.inkInverse}"
    typography: "{typography.small}"
    rounded: "{rounded.pill}"
    padding: "0.75rem 1.75rem"
  heroButton:
    backgroundColor: "{colors.inkInverse}"
    textColor: "{colors.stageDark}"
    typography: "{typography.small}"
    rounded: "{rounded.pill}"
    padding: "0.8rem 2rem"
  journalRow:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.inkPrimary}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: "2rem 0"
  mistBand:
    backgroundColor: "{colors.surfaceSubtle}"
    textColor: "{colors.inkSecondary}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: "5rem 0"
  aliasTable:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.inkPrimary}"
    typography: "{typography.small}"
    rounded: "{rounded.none}"
    padding: "0.85rem 1rem"
  hairlineDivider:
    backgroundColor: "{colors.hairline}"
    height: "1px"
  readingProgress:
    backgroundColor: "{colors.accentDoorOchre}"
    height: "2px"
  railActiveBar:
    backgroundColor: "{colors.accentDoorOchreLight}"
    width: "2px"
    height: "40px"
---

## Overview

HaizhuAI pairs an uninterrupted, full-bleed seasonal subway film stage (`100dvh`, anchored by a centered ochre-yellow carriage door) with a globally interactive, gallery-white editorial blog synced from Notion and served on Cloudflare Workers. Every layout decision favors stillness, architectural whitespace, hairline separation, and unmistakable serif/sans contrast over boxed card templates.

## Colors

The palette derives directly from the carriage photography rather than generic beige or dark-neon themes:

- **Stage (`#111512`)**: Deep botanical slate housing the looping video behind a soft optical vignette so ivory text clears 7:1 contrast without dimming the hydrangeas, amber bouquets, or winter frost.
- **Gallery Canvas (`#F8F7F4`)**: Crisp, cool-neutral alabaster paper for long-form reading below the fold.
- **Botanical Mist (`#F0EFEA`)**: Secondary alternating section band separating the four-seasons plate study and MCP workbench architecture without card borders.
- **Ink (`#141815` / `#525852`)**: Deep obsidian and moss slate achieving >15:1 and >6.8:1 contrast against `{colors.canvas}`.
- **Primary (`#1E3A2F`)**: Conservatory Pine for primary interactive pills and text link accents.
- **Carriage Door Ochre (`#C79218` / `#E5B842`)**: Echoes the centered yellow subway door inside the active reading hairline and film season rail.

Seasonal semantic text marks used in journal metadata: Spring `#9E5C6B`, Summer `#2E5943`, Autumn `#966117`, Winter `#486274`.

## Typography

Strictly two font families across the entire site:

1. **Serif (`Cormorant Garamond` + `Noto Serif SC` / `Songti SC` CJK fallback)** for display scale, sweeping calligraphic italics inside `Haizhu AI IS NOW Live`, section headings, and article titles.
2. **Sans (`Plus Jakarta Sans` + `PingFang SC` / `Microsoft YaHei UI` CJK fallback)** for crisp structural tension inside the mixed hero display, navigation links, body prose, and metadata. Use `font-variant-numeric: tabular-nums` instead of adding a third monospace face for dates, issue numbers, and reading durations.

Below the opening hero and navbar brand wordmark, every element locks onto three consistent body sizes: `heading` (`2.125rem`), `body` (`1rem`), and `small` (`0.875rem`). Zero text above the fold falls below `14px`.

## Layout

- **Full-Bleed Film Stage (`y = 0`)**: Four pinned scroll acts across a `380vh` vertical track holding one sticky `100dvh` `<video>` layer. Act I renders visibly at `opacity: 1` on initial load (`scrollY = 0`).
- **Editorial Container**: `max-width: 1240px` horizontally centered with responsive side gutters (`clamp(1.25rem, 4vw, 3.5rem)`) and vertical band padding (`clamp(4.5rem, 8.5vw, 7.5rem)`).
- **Reading Sheet**: Long-form Notion article bodies lock to `max-width: 65ch` for calm bilingual scanability.

## Elevation & Depth

Avoid drop shadows and nested floating cards. Establish depth strictly via full-bleed cinema framing, alternating subtle tonal surfaces (`#F8F7F4` vs `#F0EFEA` vs `#FFFFFF`), and `1px` crisp hairlines (`#E2E1DB`).

## Shapes

Sharp `0px` architectural corners for photography, video frames, tables, and journal rows. Reserve `999px` pill geometry strictly for the primary action button and compact circular video control.

## Motion & Micro-interaction

- **Scroll-Linked Acts & Parallax**: `requestAnimationFrame`-throttled vertical scroll calculation drives continuous `opacity`, `translate3d`, and subtle dolly-zoom depth across the 4 text blocks overlaid on the looping flower train video (`200ms` UI easing, `520ms` act reveal curve, `680ms` optical plate zoom, all using `cubic-bezier(0.22, 1, 0.36, 1)`).
- **Global Kinetic Interactions**: Smooth seasonal bokeh canvas reacting to scroll velocity and pointer breeze, spring-interpolated desktop optical cursor lens, magnetic pill buttons, draggable before/after season comparison curtain, sliding tab ink indicator, `Ctrl+K` command palette, interactive MCP pipeline trace simulator, and native View Transitions.
- **Explicit Properties Only**: Never write `transition: all`; name `opacity`, `transform`, `color`, `border-color`, `clip-path`, or `background-color`.
- **Reduced Motion**: Under `@media (prefers-reduced-motion: reduce)`, pause video autoplay, hide ambient canvas motes and custom cursor lens, disable parallax, and render all sections cleanly at full opacity.

## Voice & Content Strategy

Direct, calm, concrete prose. Feature the brand headline **Haizhu AI IS NOW Live** with calligraphic italic serif and clean sans-serif mixing. Avoid pre-heading eyebrow labels, ALL-CAPS micro-kickers, decorative non-interactive pills, synthetic live dots, and em-dashes in generated UI copy.

## Components

- **Header Bar**: Single-line desktop navigation floating borderless over `y = 0` video and shifting cleanly to frosted `#F8F7F4` with a `1px` bottom hairline once scrolled into the journal.
- **Primary Button**: Single pill CTA per content section using `{components.primaryButton}` or `{components.heroButton}` over the video stage.
- **Season Filter Tabs**: Borderless underline `role="tablist"` strip (`All`, `Spring`, `Summer`, `Autumn`, `Winter`) paired with a native `<select>` for category filtering.
- **Journal Index Rows**: Asymmetric horizontal editorial rows separated by `1px` hairlines (`{components.journalRow}`).

## Do's and Don'ts

- **Do** let the centered yellow subway door breathe beneath `Haizhu AI IS NOW Live`.
- **Do** keep consecutive paragraphs and bullet lists at identical `1rem` body sizing.
- **Do** isolate all media API keys behind the local DPAPI-sealed `haizhu-media-workbench` MCP plugin.
- **Don't** add eyebrow kickers, decorative rounded tags over photography, fake status dots, or decorative `01 / 04` prefixes above section headings.
- **Don't** nest bordered cards inside bordered cards or place multiple competing CTA buttons in one section.
