/**
 * ============================================================================
 *  ApprehensionLog.js — Rule Compliance Engine: Apprehension Flag log
 * ============================================================================
 *  Project : Design and Verification of a Regular Language Parser for
 *            MMDA Coding Rules Using Finite State Automata
 *  Course  : COSC 302 – Automata and Language Theory
 *  Group 12
 *
 *  Description:
 *    Methodology step 4: "If a match occurs on an active restriction period,
 *    an Apprehension Flag is automatically logged for administrative
 *    ticketing review."
 *
 *    This layer runs AFTER M (DFAEngine.js) and never changes Q, Σ or δ.
 *    It only reads the result of a finished run: when M halts in SC
 *    (S_Coding, verdict CODING_RESTRICTION) on a live check, one flag
 *    record is stored on the phone (AsyncStorage) for later review.
 *
 *  Flag record:
 *    { id, plate, timestamp, daySymbol, timeLabel, city, codingDay,
 *      finalState: 'SC', source: 'manual' | 'ocr',
 *      status: 'pending' | 'reviewed' | 'dismissed' }
 *    finalState is kept for documentation only; the UI never shows it.
 *
 *  Duplicate rule:
 *    A plate is flagged at most once per date per coding window
 *    (windowAt in CodingRules.js), so re-checking the same car during the
 *    same morning or evening window does not create a second flag.
 *
 *  No UI. Every function is async and catches storage errors, so a full or
 *  broken storage never crashes the app.
 * ============================================================================
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

import { STATES, VERDICT } from './DFAEngine';
import { dateKey, windowAt } from './CodingRules';

export const FLAGS_KEY = 'platewise.flags.v1';

export const FLAG_STATUS = Object.freeze({
  PENDING: 'pending',
  REVIEWED: 'reviewed',
  DISMISSED: 'dismissed',
});

const STATUSES = Object.values(FLAG_STATUS);

/** Oldest flags are dropped past this many, so the log can't grow without limit. */
export const MAX_FLAGS = 500;

// ---------------------------------------------------------------------------
//  Storage helpers
// ---------------------------------------------------------------------------
// Writes run one at a time, so two quick checks can't overwrite each other's flag.
let queue = Promise.resolve();
function serial(task) {
  const run = queue.then(task, task);
  queue = run.catch(() => {});
  return run;
}

const isFlag = (f) => !!f && typeof f.id === 'string' && typeof f.plate === 'string' && typeof f.timestamp === 'string';

const newestFirst = (a, b) => (a.timestamp < b.timestamp ? 1 : a.timestamp > b.timestamp ? -1 : 0);

async function readAll() {
  const json = await AsyncStorage.getItem(FLAGS_KEY);
  if (!json) return [];
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? parsed.filter(isFlag) : [];
  } catch {
    return []; // unreadable data is treated as an empty log
  }
}

async function writeAll(flags) {
  await AsyncStorage.setItem(FLAGS_KEY, JSON.stringify(flags.slice(0, MAX_FLAGS)));
}

/** The coding window a moment falls in, as "start-end" minutes, or null outside the hours. */
function windowKey(city, date) {
  const { inside } = windowAt(city, date.getHours() * 60 + date.getMinutes());
  return inside ? `${inside.start}-${inside.end}` : null;
}

// ---------------------------------------------------------------------------
//  Public API
// ---------------------------------------------------------------------------
/** All flags, newest first. Returns [] if storage can't be read. */
export async function getFlags() {
  try {
    return (await readAll()).sort(newestFirst);
  } catch {
    return [];
  }
}

/**
 * Logs an Apprehension Flag for a finished live check (buildCheck in App.js).
 * Only a check whose run ended in SC is logged.
 *
 * @param {object} check  the check object from buildCheck (check.source: 'manual' | 'ocr')
 * @param {Date}   [at]   when the check ran (defaults to now)
 * @returns {Promise<{ added: boolean, flag: object|null, error?: boolean }>}
 *          added = true  → a new flag was stored
 *          added = false → flag is the earlier flag for the same plate, date and window
 *                          (or null if the check was not a coding restriction / storage failed)
 */
export async function addFlag(check, at = new Date()) {
  const result = check?.result;
  if (!result || result.verdict !== VERDICT.CODING || result.finalState !== STATES.SC) {
    return { added: false, flag: null };
  }
  const plate = check.std?.plate;
  if (!plate) return { added: false, flag: null };

  try {
    return await serial(async () => {
      const flags = await readAll();
      const day = dateKey(at);
      const win = windowKey(check.city, at);
      const earlier = flags.find((f) => {
        if (f.plate !== plate) return false;
        const t = new Date(f.timestamp);
        return dateKey(t) === day && windowKey(f.city, t) === win;
      });
      if (earlier) return { added: false, flag: earlier };

      const flag = {
        id: `${at.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
        plate,
        timestamp: at.toISOString(),
        daySymbol: check.daySymbol,
        timeLabel: check.timeLabel,
        city: check.city,
        codingDay: result.codingDay,
        finalState: result.finalState,
        source: check.source === 'ocr' ? 'ocr' : 'manual',
        status: FLAG_STATUS.PENDING,
      };
      await writeAll([flag, ...flags].sort(newestFirst));
      return { added: true, flag };
    });
  } catch {
    return { added: false, flag: null, error: true };
  }
}

/** Sets a flag's status ('pending' | 'reviewed' | 'dismissed'). Returns the updated flag, or null. */
export async function setFlagStatus(id, status) {
  if (!STATUSES.includes(status)) return null;
  try {
    return await serial(async () => {
      const flags = await readAll();
      let updated = null;
      const next = flags.map((f) => {
        if (f.id !== id) return f;
        updated = { ...f, status };
        return updated;
      });
      if (updated) await writeAll(next);
      return updated;
    });
  } catch {
    return null;
  }
}

/** Deletes one flag. Returns true if it was removed. */
export async function deleteFlag(id) {
  try {
    return await serial(async () => {
      const flags = await readAll();
      const next = flags.filter((f) => f.id !== id);
      if (next.length === flags.length) return false;
      await writeAll(next);
      return true;
    });
  } catch {
    return false;
  }
}

/** Deletes every flag. Returns true on success. */
export async function clearFlags() {
  try {
    return await serial(async () => {
      await AsyncStorage.removeItem(FLAGS_KEY);
      return true;
    });
  } catch {
    return false;
  }
}
