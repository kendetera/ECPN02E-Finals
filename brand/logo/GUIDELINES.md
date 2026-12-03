# SukiMart logo: usage guide

The SukiMart logo pairs the **Floor Tile**, one Machuca cement tile and the floor every *suki* has walked on, with a **wordmark whose i is dotted with the tile's diamond**. The tile carries the store's character; the wordmark stays quiet and legible; the ochre diamond ties the two together.

![SukiMart horizontal logo](exports/png/sukimart-horizontal.png)

## The parts

| Version | File | Use it for |
| --- | --- | --- |
| Horizontal | `sukimart-horizontal.svg` | The default: site header, documents, receipts |
| Stacked | `sukimart-stacked.svg` | Square-ish spaces: login card, signage, packaging |
| Symbol | `sukimart-symbol.svg` | App icon, social avatar, stamps, pattern starts |
| Symbol, small cut | `sukimart-symbol-small.svg` | 16–31 px only (favicon); drops the centre dot, opens the joints |
| Wordmark | `sukimart-wordmark.svg` | Where the tile already appears nearby (e.g. beside the tile pattern band) |
| Reversed (any of the above) | `*-reversed.svg` | On oxblood, slate or photos; the cream tile is drawn slightly thinner so it doesn't look heavier |
| One colour | `exports/<version>/*-black.svg`, `*-white.svg`, `*-mono-7a2a26.svg` | Stamps, embroidery, fax, single-ink print |

The masters are built by `build-logo.mjs` (run `node brand/logo/build-logo.mjs`). The wordmark is outlined from Schibsted Grotesk 800 (SIL Open Font License), so no font is needed to open the files.

## Colour

| Name | HEX | RGB | CMYK (approx.) | Role in the logo |
| --- | --- | --- | --- | --- |
| Oxblood | `#7a2a26` | 122 42 38 | 0 66 69 52 | Tile body and wordmark |
| Ochre | `#c98a2b` | 201 138 43 | 0 31 79 21 | Corner discs, centre dot, i-dot only |
| Slate | `#3c4f5c` | 60 79 92 | 35 14 0 64 | Alternative dark background |
| Tile | `#f3efe7` | 243 239 231 | 0 2 5 5 | Preferred light background; reversed ink |

CMYK values are straight conversions; proof them on press before a print run. No Pantone match has been checked.

Contrast: oxblood on tile is 8.4:1 and tile on slate is 7.4:1, so both read easily. Ochre on tile is only 2.6:1, which is why ochre is never used for the wordmark letters, only for the accents.

## Approved backgrounds

- **Colour logo:** tile cream (preferred) or white.
- **Reversed logo:** oxblood (preferred) or slate.
- **Photos:** the reversed or white logo, on a calm, dark area of the photo.
- Anything else: use the one-colour black or white version.

## Clear space and minimum size

- **Clear space:** keep empty space on every side at least as wide as one **corner disc** (about a fifth of the tile's height). Nothing else (text, edges, other logos) goes inside it.
- **Minimum sizes:**
    - Horizontal: 32 px (8 mm) tall
    - Stacked: 64 px (16 mm) tall
    - Wordmark: 20 px (5 mm) tall
    - Symbol: 32 px; from 31 px down to 16 px use the small cut

## Don't

- Don't redraw, stretch, slant or rotate the logo, or retype the name in a font.
- Don't recolour the parts, swap oxblood and ochre, or put ochre on the letters.
- Don't drop the diamond i-dot or replace it with a round dot.
- Don't add outlines, shadows, gradients or glows.
- Don't place the colour logo on oxblood or slate; use the reversed version.
- Don't box the symbol inside another shape, except the app-icon tile provided.
- Don't change the spacing between the tile and the name.

## Web icons

`exports/symbol/` holds `favicon.ico` (16/32/48), `favicon.svg` (the small cut), `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `maskable-512.png` and `site.webmanifest`. Paste `head-snippet.html` into the page `<head>` after copying the files to the site's public folder.

## Notes

- SukiMart is a fictional store for a class project. Before any real-world use, run a professional trademark search; this guide does not clear the mark.
- The presentation board is `board/sukimart-logo-board.html` (slides as PNGs in `board/slides/`).
