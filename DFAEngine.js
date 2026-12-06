/**
 * DFAEngine.js
 * The automaton M = (Q, Σ, δ, S0, F) for MMDA number coding. Pure logic, no UI.
 *
 * Input string w, one symbol per array element:
 *   L L L D D D D Day Time      e.g. ['N','A','B','1','2','3','4','Mon','p']
 *
 * Any (state, symbol) pair not listed in δ goes to the trap state SX,
 * and SX never leaves.
 */

// ---------------------------------------------------------------------------
// Q — states
// ---------------------------------------------------------------------------
export const STATES = Object.freeze({
  S0: 'S0', // start
  S1: 'S1', // 1 letter read
  S2: 'S2', // 2 letters read
  S3: 'S3', // 3 letters read
  S4: 'S4', // 1st digit read
  S5: 'S5', // 2nd digit read
  S6: 'S6', // 3rd digit read
  G1: 'G1', // plate ends 1/2
  G2: 'G2', // plate ends 3/4
  G3: 'G3', // plate ends 5/6
  G4: 'G4', // plate ends 7/8
  G5: 'G5', // plate ends 9/0
  SR: 'SR', // coding day for this plate
  SN: 'SN', // not a coding day for this plate
  SC: 'SC', // S_Coding  (accepting): coding restriction applies
  SA: 'SA', // S_Allowed (accepting): vehicle may travel
  SX: 'SX', // trap
});

const { S0, S1, S2, S3, S4, S5, S6, G1, G2, G3, G4, G5, SR, SN, SC, SA, SX } = STATES;

const START_STATE = S0;
const ACCEPTING_STATES = Object.freeze([SC, SA]);

// ---------------------------------------------------------------------------
// Σ — alphabet: letters A–Z, digits 0–9, day symbols, time symbols
// ---------------------------------------------------------------------------
export const DAY_SYMBOLS = Object.freeze(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Hol']);
const TIME_SYMBOLS = Object.freeze(['p', 'o']); // p = peak (coding hours), o = off-peak

const isLetter = (a) => typeof a === 'string' && /^[A-Z]$/.test(a);
const isDigit = (a) => typeof a === 'string' && /^[0-9]$/.test(a);
const isDay = (a) => DAY_SYMBOLS.includes(a);
const isTime = (a) => TIME_SYMBOLS.includes(a);

// ---------------------------------------------------------------------------
// Coding groups: last plate digit → group → coding day
// ---------------------------------------------------------------------------
const DIGIT_TO_GROUP = Object.freeze({
  1: G1, 2: G1,
  3: G2, 4: G2,
  5: G3, 6: G3,
  7: G4, 8: G4,
  9: G5, 0: G5,
});

export const GROUP_CODING_DAY = Object.freeze({
  G1: 'Mon',
  G2: 'Tue',
  G3: 'Wed',
  G4: 'Thu',
  G5: 'Fri',
});

// ---------------------------------------------------------------------------
// δ : Q × Σ → Q
// ---------------------------------------------------------------------------
const ON_LETTER = Object.freeze({ S0: S1, S1: S2, S2: S3 });
const ON_DIGIT = Object.freeze({ S3: S4, S4: S5, S5: S6 });

function delta(q, a) {
  // Plate letters: S0 -L-> S1 -L-> S2 -L-> S3
  if (q in ON_LETTER) return isLetter(a) ? ON_LETTER[q] : SX;

  // Plate digits: S3 -D-> S4 -D-> S5 -D-> S6
  if (q in ON_DIGIT) return isDigit(a) ? ON_DIGIT[q] : SX;

  // Last digit picks the group: S6 -D-> G1..G5
  if (q === S6) return isDigit(a) ? DIGIT_TO_GROUP[a] : SX;

  // Day: the group's coding day → SR, any other day (or Hol) → SN
  if (q in GROUP_CODING_DAY) {
    if (!isDay(a)) return SX;
    return a === GROUP_CODING_DAY[q] ? SR : SN;
  }

  // Time on a coding day: peak → SC, off-peak → SA
  if (q === SR) {
    if (a === 'p') return SC;
    if (a === 'o') return SA;
    return SX;
  }

  // Time on any other day: p or o → SA
  if (q === SN) return isTime(a) ? SA : SX;

  // SC, SA, SX: input must end here
  return SX;
}

// ---------------------------------------------------------------------------
// Acceptor
// ---------------------------------------------------------------------------
export const VERDICT = Object.freeze({
  CODING: 'CODING_RESTRICTION',
  ALLOWED: 'ALLOWED',
  REJECTED: 'REJECTED',
});

/**
 * Runs M on w, starting at S0.
 *
 * @param {string[]} symbols  standardized input string w
 * @returns {{
 *   accepted: boolean,       // final state ∈ F
 *   finalState: string,
 *   verdict: 'CODING_RESTRICTION' | 'ALLOWED' | 'REJECTED',
 *   path: string[],          // S0, q1, …, qn  (length = symbols.length + 1)
 *   codingDay: string|null,  // coding day of the plate's group, if one was reached
 * }}
 */
export function runDFA(symbols) {
  const w = Array.isArray(symbols) ? symbols : [];

  const path = [START_STATE];
  for (const a of w) path.push(delta(path[path.length - 1], a));

  const finalState = path[path.length - 1];
  const group = path.find((q) => q in GROUP_CODING_DAY);

  let verdict = VERDICT.REJECTED;
  if (finalState === SC) verdict = VERDICT.CODING;
  else if (finalState === SA) verdict = VERDICT.ALLOWED;

  return {
    accepted: ACCEPTING_STATES.includes(finalState),
    finalState,
    verdict,
    path,
    codingDay: group ? GROUP_CODING_DAY[group] : null,
  };
}
