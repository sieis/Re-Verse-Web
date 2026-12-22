# Re-Verse design guide

Re-Verse helps readers practice the weekly verse from Progress & Perfection. The design takes its cues from cut-paper music posters. Use the collage and oversized lettering for discovery. Give the verse text a quiet background and enough space to read out loud.

## Type and illustration

- Set the wordmark, headings, buttons, labels and wheel in **DM Sans**. The Latin variable font includes optical sizing and weights 100–1000. Headings use tight spacing and weights above 800. Keep smaller labels more open.
- Set the last word of the main title in **Fraunces italic**. The self-hosted Latin file is a static instance at weight 630 and optical size 105. Both fonts come from Fontsource and have SIL Open Font Licenses in `fonts/`.
- Use the system serif stack (`--font-serif`) for passage text. Aim for a 1.6 line height when showing a complete passage.
- The hand-drawn underline, orange burst and paper texture are SVGs in `art/`. Use the orange for graphic marks, never as small text on cream.
- The hero uses a 1200px transparent WebP collage with a smaller 560px AVIF source for narrow screens. The ten monochrome cutouts are decorative. Always pair them with a theme name. Keep the book, rays and ribbon clear of text.
- The site icon, social preview and installed app artwork live in `my-favicon/`. Use the open book with three rays as the mark.

## Shared palette

The two theme blocks in `styles.css` define the following colors. Prefer the variables in components.

| Role | Light | Dark |
| --- | --- | --- |
| Page | #faf8f1 | #141419 |
| Cards | #fffefa | #222228 |
| Ink | #151514 | #faf8f1 |
| Primary | #243bf5 | #a5afff |
| Orange | #ff581d | #ff581d |

Keep cobalt and white together on the home action and theme links. In dark mode the lighter primary uses dark text. The color order for the ten themes matches their first appearance in `verses.js`. The same `--sec-1` through `--sec-10` colors appear on library covers, progress segments, dialogs and quiz slices. Maintain at least 4.5:1 contrast with white labels.

## Layout

- Center the masthead and content in a 76rem column with fluid side margins. The home hero pairs a three-line title with the collage. Make the email signup the primary action and link it to the form below the tutorial. Stack the artwork after the actions on phones. Keep both actions in view before the artwork.
- Under the hero, the ten one-word themes scroll across a continuous ticker. Each theme links to its library collection. Pause on hover and provide a play and pause button. Show a stationary, scrollable list for keyboard navigation and reduced motion. The tutorial follows the links and loads YouTube on demand.
- At full width, the library has two rows of five covers. Use the same columns for the cards within each collection. Narrow layouts keep two covers per row and switch to one verse per row. Place the count at the top right of a cover and the dates under the name.
- On the quiz screen, keep the wheel and its Spin button together. The settings go alongside them on large screens and below them on small screens. Keep the orange pointer and hub visible on every slice.
- Use a thin ink outline and a short offset shadow for interactive cards. Use rounded buttons for actions and a filled segment for the current selection. Dialogs share a checkerboard band in the theme color, a native modal backdrop and one expandable panel for the hint or verse.

## Behavior

Light is the default. Load `theme.js` before paint, keep its theme colors in sync with the page backgrounds and repaint canvas content on `themechange`. Preserve visible focus outlines, button state attributes and keyboard navigation. Collapsed panels stay inert. Respect reduced motion for transitions, the theme ticker and spinning.

Serve the site from the repository root. Run `npm ci` and `npm run audit` with Chrome or Chromium installed to check mobile and desktop versions of all three pages.
