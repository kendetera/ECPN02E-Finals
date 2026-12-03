// Builds the SukiMart logo masters from one set of numbers.
// Run: node brand/logo/build-logo.mjs   (writes the SVGs next to this file)
// Wordmark outlines: concepts/wordmark-glyphs.json (Schibsted Grotesk 800, outlined with fonttools,
// letter positions from Chrome's layout at 150px with -3 letter-spacing).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const COLOR = { ox: '#7a2a26', ochre: '#c98a2b', slate: '#3c4f5c', tile: '#f3efe7' };
const glyphs = JSON.parse(readFileSync(join(here, 'concepts', 'wordmark-glyphs.json'), 'utf8'));
const WORD_D = glyphs.parts.map((p) => p.d).join('');
const WORD_W = 678.5; // advance width of the outlined word at 150px

// ---- the tile ----------------------------------------------------------------------------
// 224 tile on a 256 canvas. Concave square (corner arcs r72 centred on the tile corners),
// diamond hole, centre dot, corner quarter-discs. `joint` = gap between disc and concave edge.
function tile({ joint = 24, diamond = 60, dot = 20, body, accent }) {
  const disc = 72 - joint;
  const d = diamond;
  const parts = [
    `<path fill="${body}" fill-rule="evenodd" d="M88 16H168A72 72 0 0 0 240 88V168A72 72 0 0 0 168 240H88A72 72 0 0 0 16 168V88A72 72 0 0 0 88 16ZM128 ${128 - d}L${128 - d} 128L128 ${128 + d}L${128 + d} 128Z"/>`,
    `<path fill="${accent}" d="M16 16H${16 + disc}A${disc} ${disc} 0 0 1 16 ${16 + disc}ZM240 16V${16 + disc}A${disc} ${disc} 0 0 1 ${240 - disc} 16ZM240 240H${240 - disc}A${disc} ${disc} 0 0 1 240 ${240 - disc}ZM16 240V${240 - disc}A${disc} ${disc} 0 0 1 ${16 + disc} 240Z"/>`,
  ];
  if (dot) parts.push(`<circle fill="${accent}" cx="128" cy="128" r="${dot}"/>`);
  return parts.join('');
}

// ---- the wordmark ------------------------------------------------------------------------
// Local coordinates: baseline y=0, left x=0, 150px type. The i-dot is the tile's diamond:
// centred on the dotless-i stem (x=301), 115 above the baseline, half-diagonal 25 with a 11 cut.
function wordmark({ ink, accent }) {
  const cx = 301, cy = -115, R = 25, r = 11;
  const dot = `M${cx} ${cy - R}L${cx + R} ${cy}L${cx} ${cy + R}L${cx - R} ${cy}ZM${cx} ${cy - r}L${cx - r} ${cy}L${cx} ${cy + r}L${cx + r} ${cy}Z`;
  return `<path fill="${ink}" d="${WORD_D}"/><path fill="${accent}" fill-rule="evenodd" d="${dot}"/>`;
}
const WORD_TOP = 140; // diamond top above the baseline (115 + 25)

const svg = (w, h, title, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">\n  <title>${title}</title>\n  ${body}\n</svg>\n`;
const out = (name, content) => writeFileSync(join(here, name), content);

const light = { body: COLOR.ox, accent: COLOR.ochre, ink: COLOR.ox };
// Reversed (cream on oxblood/slate): light shapes read heavier, so the tile body is thinned
// (wider joint, larger diamond) by hand.
const dark = { body: COLOR.tile, accent: COLOR.ochre, ink: COLOR.tile, joint: 27, diamond: 63 };

for (const [suffix, c, label] of [['', light, ''], ['-reversed', dark, ' (reversed, for dark backgrounds)']]) {
  // symbol
  out(`sukimart-symbol${suffix}.svg`, svg(256, 256, `SukiMart symbol${label}`, tile(c)));

  // wordmark only: 24 margin, baseline 196
  out(`sukimart-wordmark${suffix}.svg`, svg(728, 256, `SukiMart wordmark${label}`,
    `<g transform="translate(24 196)">${wordmark(c)}</g>`));

  // horizontal: tile 16..240, gap 56, word at 0.9 (cap height ~0.42 of the tile), caps centred on the tile
  const s = 0.9, hx = 296, base = 175;
  out(`sukimart-horizontal${suffix}.svg`, svg(Math.ceil(hx + WORD_W * s + 16), 256, `SukiMart logo${label}`,
    `${tile(c)}<g transform="translate(${hx} ${base}) scale(${s})">${wordmark(c)}</g>`));

  // stacked: tile 200 centred over the word, 40 between tile and diamond top
  const sw = Math.ceil(WORD_W * s + 32), ts = 200 / 224;
  const tx = (sw - 200) / 2 - 16 * ts, sb = 16 + 200 + 40 + WORD_TOP * s;
  out(`sukimart-stacked${suffix}.svg`, svg(sw, Math.ceil(sb + 4 + 16), `SukiMart logo, stacked${label}`,
    `<g transform="translate(${tx.toFixed(2)} ${(16 - 16 * ts).toFixed(2)}) scale(${ts.toFixed(5)})">${tile(c)}</g>` +
    `<g transform="translate(16 ${sb}) scale(${s})">${wordmark(c)}</g>`));
}

// small-size cut for 16-32px: no centre dot, wider joint, larger diamond
out('sukimart-symbol-small.svg', svg(256, 256, 'SukiMart symbol, small sizes',
  tile({ ...light, joint: 32, diamond: 66, dot: 0 })));

console.log('logo masters written to', here);
