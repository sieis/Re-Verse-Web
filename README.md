![Re-Verse](my-favicon/twitterimg.png)

# Re-Verse

Re-Verse is a scripture memory app for [Progress & Perfection](https://progressandperfection.com). Browse a year of weekly passages as flashcards, or spin the Passage Wheel to drill a random one.

**Live site:** https://re-verse-web.netlify.app/

## Who it's for

Anyone memorizing Scripture — individually or as part of a group study.

## How to use it

1. Open [Re-Verse](https://re-verse-web.netlify.app/), press **Start memorizing**, and browse passages by theme in the [library](https://re-verse-web.netlify.app/app/).
2. Pick a theme to flip through its passage flashcards, or choose **All Passages**.
3. Say the passage from memory, then check yourself against the card.
4. Once you can say it, tap the check on the card (or **Mark memorized** in the pop-up).

## Pages

- **Home** (`/`): landing page with the title, tagline, a **Start memorizing** button, and a tutorial video.
- **Library** (`/app/`): the passage flashcards (formerly the home page).
- **Passage Wheel** (`/verse-wheel/`): random passage spinner.

## Memorized progress

Check off a verse once you can say it from memory (on the card, with **Mark memorized** in the pop-up, or on the Passage Wheel result). Each theme card shows its count, and finishing every passage in a theme earns a level. The level pill in the header shows where you stand; in the library, tap it to open or close the full progress card. Progress is honor-system and saved in this browser (`localStorage`, key `reverse-progress-v1`), keyed by the verse `slug` in `verses.js`. The level rule lives in `stats()` in `progress.js`. Since themes grow week by week, a finished theme reopens when a new verse joins it.

On the Passage Wheel, the **All / Memorized / Not memorized** toggle chooses which passages are on the wheel.

## Sync across devices

Sign in from the progress card in the library with an emailed link and your progress follows you to any device. Uses Supabase (`sync.js`, project "Progress and Perfection Verses"). The table and its access rules are in `supabase/schema.sql`; the project URL and publishable key are at the top of `sync.js` (clear them to turn sync off).

## Passage Wheel

Prefer to be surprised? Open the [Passage Wheel](https://re-verse-web.netlify.app/verse-wheel/) from the link in the header, or press **Spin** to land on a random passage. The pick appears full screen until dismissed, with a **Show hint** button (first five words) and a **Show passage** button (full ESV text). Choose a spin time (1 or 3 seconds, default 1) and **No Repeats** (the default) or **True Random** (no verse comes up twice until all have been seen). A session tracker shows which verses were picked and how many times. Use the **Sections** controls to add or remove whole sections from the wheel, and the **×** on any tracker entry to drop a single verse (restore it from the **Removed passages** list). Session data lives in `sessionStorage`, so it survives leaving the page but resets when the tab closes. The wheel reads `verses.js`, so new weekly passages appear on it automatically.

## Look and feel

The site defaults to a light theme; the sun/moon button in the header switches to dark and remembers the choice (`localStorage`). All colors live in two token blocks at the top of `styles.css` (light, then `html[data-theme="dark"]`). Edit those to recolor the whole site, including the wheel canvas. The seven section colors are `--sec-1` to `--sec-7`.
