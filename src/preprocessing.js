// preprocessing.js — part of PlateWise PH (moved out of App.js).

import { runDFA, VERDICT } from '../DFAEngine';
import { clockLabel, holidayOn, rulesFor, timeToSymbol, windowAt, windowShort } from '../CodingRules';

// ============================================================================
//  PREPROCESSING LAYER
// ============================================================================

/** Text commonly printed on Philippine plates that is not part of the plate number. */
export const NOISE_TOKENS = [
  'REPUBLIC OF THE PHILIPPINES',
  'REPUBLIKA NG PILIPINAS',
  'LAND TRANSPORTATION OFFICE',
  'METRO MANILA',
  'PHILIPPINES',
  'PILIPINAS',
  'FOR HIRE',
  'GOVERNMENT',
  'DIPLOMATIC',
  'MINDANAO',
  'VISAYAS',
  'PRIVATE',
  'LUZON',
  'NCR',
  'LTO',
];

/** OCR look-alike fixes, applied by position (letters at 1–3, digits at 4–7). OCR input only. */
const DIGIT_TO_LETTER = { 0: 'O', 1: 'I', 2: 'Z', 4: 'A', 5: 'S', 6: 'G', 7: 'T', 8: 'B' };
const LETTER_TO_DIGIT = { O: '0', Q: '0', D: '0', U: '0', I: '1', L: '1', Z: '2', A: '4', S: '5', G: '6', T: '7', B: '8' };

const PLATE_PATTERN = /[A-Z]{3}[0-9]{4}/;
/** OCR swaps that happen constantly on plate fonts; they cost less when ranking candidates. */
const COMMON_SWAPS = new Set(['O→0', 'Q→0', 'D→0', 'I→1', 'L→1', '0→O', '1→I']);
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function stripNoise(text) {
  let out = text;
  const removed = [];
  [...NOISE_TOKENS]
    .sort((a, b) => b.length - a.length)
    .forEach((token) => {
      const re = new RegExp(`\\b${escapeRegex(token).replace(/ /g, '\\s+')}\\b`, 'g');
      if (re.test(out)) {
        removed.push(token);
        out = out.replace(re, ' ');
      }
    });
  return { text: out, removed };
}

export const collapse = (text) => text.replace(/[^A-Z0-9]/g, '');

function correctLookalikes(seven) {
  const fixes = [];
  const chars = seven.split('').map((c, i) => {
    if (i < 3 && DIGIT_TO_LETTER[c]) {
      fixes.push(`${c}→${DIGIT_TO_LETTER[c]} (pos ${i + 1})`);
      return DIGIT_TO_LETTER[c];
    }
    if (i >= 3 && LETTER_TO_DIGIT[c]) {
      fixes.push(`${c}→${LETTER_TO_DIGIT[c]} (pos ${i + 1})`);
      return LETTER_TO_DIGIT[c];
    }
    return c;
  });
  return { value: chars.join(''), fixes };
}

/**
 * Every plate-shaped reading (L L L D D D D) hidden in OCR text, best first.
 * Slides a 7-character window over each line (and over pairs of adjacent lines),
 * applies the positional look-alike fixes, and scores each result:
 * cost = look-alike fixes (0.5 for very common swaps like I↔1, O↔0; 1 for the rest)
 *        + 0.6 per stray character on that line.
 *
 * @param {string} raw  OCR text
 * @returns {{ plate: string, cost: number }[]}
 */
export function plateCandidates(raw) {
  if (!raw || !raw.trim()) return [];
  const lines = raw.normalize('NFKC').toUpperCase().split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const pieces = new Set();
  lines.forEach((line, i) => {
    const clean = collapse(stripNoise(line).text);
    pieces.add(collapse(line));
    pieces.add(clean);
    if (i < lines.length - 1) pieces.add(clean + collapse(stripNoise(lines[i + 1]).text));
  });
  const best = new Map();
  pieces.forEach((piece) => {
    for (let k = 0; k + 7 <= piece.length; k += 1) {
      const { value, fixes } = correctLookalikes(piece.slice(k, k + 7));
      if (!/^[A-Z]{3}[0-9]{4}$/.test(value)) continue;
      const fixCost = fixes.reduce((sum, f) => sum + (COMMON_SWAPS.has(f.slice(0, 3)) ? 0.5 : 1), 0);
      const cost = fixCost + (piece.length - 7) * 0.6;
      if (!best.has(value) || best.get(value) > cost) best.set(value, cost);
    }
  });
  return [...best.entries()].sort((a, b) => a[1] - b[1]).map(([plate, cost]) => ({ plate, cost }));
}

/**
 * Majority vote across several readings of the same plate, character by character.
 * Ties go to the earliest reading.
 *
 * @param {(string|null)[]} readings  best plate from each shot (null if none)
 * @returns {{ plate: string, agree: number, valid: number, total: number } | null}
 */
export function votePlate(readings) {
  const valid = readings.filter(Boolean);
  if (!valid.length) return null;
  let plate = '';
  for (let i = 0; i < 7; i += 1) {
    const counts = new Map();
    valid.forEach((p) => counts.set(p[i], (counts.get(p[i]) || 0) + 1));
    plate += [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
  }
  return { plate, agree: valid.filter((p) => p === plate).length, valid: valid.length, total: readings.length };
}

/**
 * String Standardization.
 * Takes raw OCR text or a manually typed plate and returns a clean
 * character array for the DFA. It never decides validity — the DFA does.
 *
 * @param {string} raw
 * @param {'manual'|'ocr'} source
 * @returns {{ plate: string, chars: string[], log: string[] }}
 */
export function standardizeInput(raw, source = 'manual') {
  const log = [];
  if (!raw || !raw.trim()) return { plate: '', chars: [], log };

  // 1. Unicode + case normalization (full-width chars, lowercase, etc.)
  const upper = raw.normalize('NFKC').toUpperCase();
  if (upper !== raw) log.push('Normalized to uppercase / standard characters');

  if (source === 'manual') {
    // Manual entry: strip separators only. No noise-token removal and no look-alike
    // guessing — whatever the user typed reaches the DFA so malformed plates are rejected.
    const plate = collapse(upper);
    if (/[^A-Z0-9]/.test(upper)) log.push('Stripped whitespace, hyphens and symbols');
    return { plate, chars: plate.split(''), log };
  }

  // OCR entry: examine line by line, since a plate photo usually has several text lines.
  const lines = upper.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  log.push(`OCR returned ${lines.length} line(s)`);

  // a0) A line that is exactly a plate before any noise removal (protects plates like "NCR 1234")
  for (const line of lines) {
    const c = collapse(line);
    if (c.length === 7 && PLATE_PATTERN.test(c)) {
      log.push(`Stripped whitespace, hyphens and symbols from "${line}"`);
      return { plate: c, chars: c.split(''), log };
    }
  }

  const removedAll = new Set();
  const cleanedLines = lines.map((line) => {
    const { text, removed } = stripNoise(line);
    removed.forEach((r) => removedAll.add(r));
    return collapse(text);
  });
  if (removedAll.size) log.push(`Removed noise tokens: ${[...removedAll].join(', ')}`);
  log.push('Stripped whitespace, hyphens and symbols');

  // a) A line that already contains L L L D D D D
  for (const line of cleanedLines) {
    const m = line.match(PLATE_PATTERN);
    if (m) {
      if (line.length !== 7) log.push(`Isolated plate segment "${m[0]}" from "${line}"`);
      return { plate: m[0], chars: m[0].split(''), log };
    }
  }

  // b) OCR look-alike errors and stray characters (e.g. "N4B 12O4", "INCA 1231.")
  const cands = plateCandidates(cleanedLines.join('\n'));
  if (cands.length) {
    log.push(`Corrected OCR look-alikes / stray characters → "${cands[0].plate}"`);
    return { plate: cands[0].plate, chars: cands[0].plate.split(''), log };
  }

  // c) Plate split across lines (e.g. "ABC" / "1234")
  const joined = cleanedLines.join('');
  const m = joined.match(PLATE_PATTERN);
  if (m) {
    log.push(`Joined OCR lines and isolated "${m[0]}"`);
    return { plate: m[0], chars: m[0].split(''), log };
  }

  // d) Nothing plate-shaped: pass the longest line through; the DFA will show where it fails.
  const fallback = cleanedLines.reduce((a, b) => (b.length > a.length ? b : a), '');
  log.push('No L-L-L-D-D-D-D segment found; passing longest line to the DFA as-is');
  return { plate: fallback, chars: fallback.split(''), log };
}

// ---------------------------------------------------------------------------
//  Calendar + time symbols
// ---------------------------------------------------------------------------
export const JS_DAY_TO_SYMBOL = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Peak windows per city and the holiday calendar live in CodingRules.js:
//   timeToSymbol(h, m, city) → 'p' | 'o'     holidayOn(date) → holiday name | null

export const pad = (n) => String(n).padStart(2, '0');
export const to24 = (h12, mer) => (h12 % 12) + (mer === 'PM' ? 12 : 0);
export const label12 = (h24, m) => `${h24 % 12 === 0 ? 12 : h24 % 12}:${pad(m)} ${h24 >= 12 ? 'PM' : 'AM'}`;

export const DAY_NAME = {
  Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday',
  Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday', Hol: 'Holiday',
};
export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
export const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const DAY_ENDINGS = { Mon: '1 · 2', Tue: '3 · 4', Wed: '5 · 6', Thu: '7 · 8', Fri: '9 · 0' };

export const NCR_CITIES = [
  'Caloocan', 'Las Piñas', 'Makati', 'Malabon', 'Mandaluyong', 'Manila', 'Marikina', 'Muntinlupa',
  'Navotas', 'Parañaque', 'Pasay', 'Pasig', 'Pateros', 'Quezon City', 'San Juan', 'Taguig', 'Valenzuela',
];

export const formatPlate = (p) => (/^[A-Z]{3}[0-9]{4}$/.test(p) ? `${p.slice(0, 3)} ${p.slice(3)}` : p);

/** Runs only the plate part of M (S0 … S6 → G) and returns the group state, or null. */
export function plateGroup(chars) {
  if (!chars.length) return null;
  const s = runDFA(chars).finalState;
  return /^G[1-5]$/.test(s) ? s : null;
}

/** Full pipeline: standardize → build symbol string w → run M. */
export function buildCheck({ raw, source, day, h24, m, holiday, holidayName = null, mode, city }) {
  const std = standardizeInput(raw, source);
  const daySymbol = holiday ? 'Hol' : day;
  const timeSymbol = timeToSymbol(h24, m, city);
  const symbols = std.chars.length ? [...std.chars, daySymbol, timeSymbol] : [];
  const result = runDFA(symbols);
  const valid = result.verdict !== VERDICT.REJECTED;
  return {
    std,
    symbols,
    result,
    valid,
    plateDisplay: formatPlate(std.plate) || '—',
    lastDigit: valid ? std.plate[6] : '—',
    day,
    daySymbol,
    holiday,
    holidayName,
    timeLabel: label12(h24, m),
    timeSymbol,
    mode,
    city,
    source,
    rules: rulesFor(city),
  };
}

/**
 * Holiday status for a date: the national calendar first, then the manual switch
 * (for Eid'l Fitr / Eid'l Adha, local holidays or sudden suspensions).
 */
export function holidayFor(date, manual) {
  const name = holidayOn(date);
  if (name) return { holiday: true, holidayName: name, auto: true };
  return { holiday: !!manual, holidayName: null, auto: false };
}

export const shortDate = (d) => d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' });

/**
 * Coding status of one car at a given moment (runs the same DFA check).
 * kind: 'coding' (restricted now) | 'codingDay' (coding day, outside the hours)
 *       | 'free' (not its coding day) | 'holiday' | 'invalid'
 */
export function carStatus(plate, now, manualHoliday, city) {
  const h24 = now.getHours();
  const m = now.getMinutes();
  const day = JS_DAY_TO_SYMBOL[now.getDay()];
  const hol = holidayFor(now, manualHoliday);
  const c = buildCheck({ raw: plate, source: 'manual', day, h24, m, ...hol, mode: 'live', city });
  const codingDay = c.result.codingDay;
  const t = h24 * 60 + m;
  const { inside, next } = windowAt(city, t);
  if (!c.valid) return { kind: 'invalid', label: 'Invalid plate', sub: 'Edit or remove this car.', check: c };
  if (c.result.verdict === VERDICT.CODING) {
    return { kind: 'coding', label: 'In coding now', sub: `Restricted until ${clockLabel(inside.end)}`, check: c };
  }
  if (c.result.path.includes('SR')) {
    let sub = 'Coding is over for today';
    if (next && next === rulesFor(city).windows[0]) sub = `Coding starts at ${clockLabel(next.start)}`;
    else if (next) sub = `Coding again ${windowShort(next)}`;
    return { kind: 'codingDay', label: 'Coding day', sub, check: c };
  }
  if (hol.holiday) {
    const why = hol.holidayName || 'Holiday';
    return { kind: 'holiday', label: 'No coding', sub: `${why} · usual coding day ${DAY_NAME[codingDay]}`, check: c };
  }
  return { kind: 'free', label: 'No coding today', sub: `Coding day: ${DAY_NAME[codingDay]}`, check: c };
}
