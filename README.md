![Re-Verse](my-favicon/twitterimg.png)

# Re-Verse

Re-Verse is a practice tool for the yearlong [Progress & Perfection](https://progressandperfection.com) Scripture Memory Challenge. [Join the email list](https://verses.progressandperfection.com/#subscribe) for weekly reminders, then practice the 52 passages with flashcards and the Verse Wheel.

**Live site:** https://verses.progressandperfection.com/

## Who it's for

Anyone memorizing Scripture — individually or as part of a group study.

## How to use it

1. Open [Re-Verse](https://verses.progressandperfection.com/), press **Start memorizing**, and browse passages by theme in the [library](https://verses.progressandperfection.com/app/).
2. Pick a theme to flip through its passage flashcards, or choose **All Passages**.
3. Say the passage from memory, then check yourself against the card.
4. Once you can say it, tap the check on the card (or **Mark memorized** in the pop-up).

## Pages

- **Home** (`/`): signup for weekly passage reminders, a scrolling ticker that links to each theme, and a tutorial video.
- **Library** (`/app/`): the passage flashcards (formerly the home page).
- **Verse Wheel** (`/verse-wheel/`): random passage spinner.
- **Type** (`/type/`): typing practice, formerly [re-Type](https://github.com/sieis/re-type).

## Reading plan

The ten themes follow the [year of verses](https://github.com/sieis/progress-and-perfection-scheduled/blob/main/Progress_and_Perfection_Year_of_Verses.md). Weeks 1–45 form nine groups of five. **Endurance** covers weeks 46–52 and ends with Hebrews 12:1–2. The library, progress levels and quiz share the section order from `verses.js`. Existing checkmarks stay attached to the same verses. Level numbers can change as the app recalculates completed themes.

## Memorized progress

Check off a passage once you can say it from memory (on the card, with **Mark memorized** in the pop-up, or on the Verse Wheel result). Each theme card shows its count, and finishing every passage in a theme earns a level. The level pill in the header shows where you stand; in the library, tap it to open or close the full progress card. Progress is honor-system and saved in this browser (`localStorage`, key `reverse-progress-v1`), keyed by the verse `slug` in `verses.js`. The level rule lives in `stats()` in `progress.js`. Since themes grow week by week, a finished theme reopens when a new verse joins it.

On the Verse Wheel, the **All / Memorized / Not memorized** toggle chooses which passages are on the wheel.

## Sync across devices (turned off)

Progress stays in the browser for now. To turn sync back on, uncomment the two script tags near the bottom of `app/index.html` and `verse-wheel/index.html`. With sync on, you sign in from the progress card in the library with an emailed link and your progress follows you to any device. Uses Supabase (`sync.js`, project "Progress and Perfection Verses"). The table and its access rules are in `supabase/schema.sql`; the project URL and publishable key are at the top of `sync.js` (clear them to turn sync off).

## Verse Wheel

Prefer to be surprised? Open the [Verse Wheel](https://verses.progressandperfection.com/verse-wheel/) from **Quiz** in the header. Press **Spin** or tap the wheel to land on a random passage. The pick appears full screen until dismissed, with a **Show hint** button (first five words) and a **Show passage** button (full ESV text). Choose a spin time of 1 or 3 seconds. **No Repeats** waits until every verse has appeared before starting a new round. **True Random** can pick the same verse twice in a row. A session tracker shows which verses were picked and how many times. Use the **Sections** controls to add or remove whole sections from the wheel, and the **×** on any tracker entry to drop a single verse (restore it from the **Removed passages** list). Session data lives in `sessionStorage`, so it survives leaving the page but resets when the tab closes. The wheel reads `verses.js`, so new weekly passages appear on it automatically.

## Typing practice

[Type](https://verses.progressandperfection.com/type/) has all 52 passages from `verses.js`, grouped by theme. The passage clock starts on the first letter. It shows words per minute (five characters count as a word), accuracy (corrected typos still count) and a session timer. **Hard Mode** blanks the passage until you type it. Punctuation is not checked: type it or leave it out, and a space works for a dash. "Lord" is accepted for "LORD". **Random** picks the next passage at random, with no repeats until all 52 have come up. Pasting is blocked. Link to a passage with `?verse=<slug>` or a theme with `?theme=<name>`. Text size, Hard Mode, Random, last passage and best speeds are saved in this browser (`reverse-typing-v1`).

## Look and feel

The site defaults to light mode. The sun/moon button switches themes and saves the choice in this browser. See the [design guide](design.md) for the typography, artwork, colors and responsive layouts.
