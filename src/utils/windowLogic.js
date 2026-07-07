import {
  addDays,
  addHours,
  setHours,
  setMinutes,
  setSeconds,
  startOfDay,
  differenceInMilliseconds,
  isWithinInterval,
  format
} from 'date-fns';

/* ────────────────────────────────────────────────────────
 * Chronotype survey windows (hours)
 *
 * Each group has Morning (M), Afternoon (A), Evening (E).
 * Group C evening uses 22–25 → 25 means 01:00 next calendar day.
 * ──────────────────────────────────────────────────────── */
export const WINDOWS = {
  A: { M: [7, 10],  A: [13, 16], E: [19, 22] },
  B: { M: [9, 12],  A: [14, 17], E: [20, 23] },
  C: { M: [11, 14], A: [16, 19], E: [22, 25] }  // 25 = 01:00 next calendar day
};

/* ────────────────────────────────────────────────────────
 * Study Day Calculation
 *
 * The study day resets at 04:00, NOT midnight.
 *   - Day 0 = enrollment date (everything up to 04:00 on enrollment+1)
 *   - Day 1 starts at 04:00 the calendar day after enrollment
 *   - etc.
 *
 * Strategy: shift simulatedNow back by 4 hours, then compute
 * calendar-day difference from enrollment date.
 * ──────────────────────────────────────────────────────── */

/**
 * Returns the current study day number (integer ≥ 0).
 *
 * @param {Date|string} enrollmentDate - Date the participant enrolled.
 * @param {Date}        simulatedNow   - Current (possibly simulated) time.
 * @returns {number} Study day: 0, 1, 2, … 14, 15+
 */
export function getStudyDay(enrollmentDate, simulatedNow) {
  const enrollment = new Date(enrollmentDate);
  const enrollmentDay = startOfDay(enrollment);

  // Shift "now" back by 4 hours so that 04:00 acts as midnight
  const shifted = new Date(simulatedNow.getTime() - 4 * 60 * 60 * 1000);
  const shiftedDay = startOfDay(shifted);

  const diffMs = shiftedDay.getTime() - enrollmentDay.getTime();
  const diffDays = Math.round(diffMs / (24 * 60 * 60 * 1000));

  return Math.max(0, diffDays);
}

/* ────────────────────────────────────────────────────────
 * Study Day Boundary
 * ──────────────────────────────────────────────────────── */

/**
 * Returns the start and end timestamps of a given study day.
 *
 * @param {Date|string} enrollmentDate - Enrollment date.
 * @param {number}      dayNumber      - Study day (1-based for real days, 0 = enrollment day).
 * @returns {{ start: Date, end: Date }}
 */
export function getStudyDayBoundary(enrollmentDate, dayNumber) {
  const enrollment = new Date(enrollmentDate);
  const enrollmentDay = startOfDay(enrollment);

  // Day N starts at 04:00 on (enrollmentDay + N days)
  const dayStart = addDays(enrollmentDay, dayNumber);
  const start = setSeconds(setMinutes(setHours(dayStart, 4), 0), 0);

  // Ends at 03:59:59 the next calendar day
  const dayEnd = addDays(dayStart, 1);
  const end = setSeconds(setMinutes(setHours(dayEnd, 3), 59), 59);

  return { start, end };
}

/* ────────────────────────────────────────────────────────
 * Window Time Calculation
 * ──────────────────────────────────────────────────────── */

/**
 * Returns open/close Date objects for a specific window on a reference date.
 *
 * For Group C evening (22–25): closeTime is 01:00 the next calendar day.
 *
 * @param {string} group         - 'A', 'B', or 'C'
 * @param {string} surveyType    - 'M', 'A', or 'E'
 * @param {Date}   referenceDate - Any date whose calendar day to use.
 * @returns {{ openTime: Date, closeTime: Date }}
 */
export function getWindowTimes(group, surveyType, referenceDate) {
  const ref = new Date(referenceDate);
  const day = startOfDay(ref);

  const [openHour, closeHour] = WINDOWS[group][surveyType];

  const openTime = setSeconds(setMinutes(setHours(new Date(day), openHour), 0), 0);

  let closeTime;
  if (closeHour > 23) {
    // Wraps into next calendar day (e.g. 25 → 01:00 next day)
    const nextDay = addDays(day, 1);
    closeTime = setSeconds(setMinutes(setHours(new Date(nextDay), closeHour - 24), 0), 0);
  } else {
    closeTime = setSeconds(setMinutes(setHours(new Date(day), closeHour), 0), 0);
  }

  return { openTime, closeTime };
}

/* ────────────────────────────────────────────────────────
 * Current / Next Window
 * ──────────────────────────────────────────────────────── */

/**
 * Determines if `simulatedNow` falls within one of the group's windows.
 *
 * For Group C evening, also checks whether the current time (if 00:00-01:00)
 * falls in the window that opened at 22:00 YESTERDAY.
 *
 * @param {string} group        - 'A', 'B', or 'C'
 * @param {Date}   simulatedNow - Current simulated time.
 * @returns {{ surveyType: string, openTime: Date, closeTime: Date } | null}
 */
export function getCurrentWindow(group, simulatedNow) {
  const now = new Date(simulatedNow);
  const surveyTypes = ['M', 'A', 'E'];

  for (const st of surveyTypes) {
    const { openTime, closeTime } = getWindowTimes(group, st, now);

    // Normal check: is `now` within [openTime, closeTime)?
    if (now >= openTime && now < closeTime) {
      return { surveyType: st, openTime, closeTime };
    }

    // Group C evening special case: if now is between midnight and 01:00,
    // check if YESTERDAY's 22:00 window is still open.
    if (group === 'C' && st === 'E') {
      const nowHour = now.getHours();
      if (nowHour >= 0 && nowHour < 1) {
        const yesterday = addDays(startOfDay(now), -1);
        const { openTime: yOpen, closeTime: yClose } = getWindowTimes(group, 'E', yesterday);
        if (now >= yOpen && now < yClose) {
          return { surveyType: 'E', openTime: yOpen, closeTime: yClose };
        }
      }
    }
  }

  return null;
}

/**
 * Returns the next upcoming survey window after `simulatedNow`.
 *
 * If all windows for today have passed, returns tomorrow's first window.
 *
 * @param {string} group        - 'A', 'B', or 'C'
 * @param {Date}   simulatedNow - Current simulated time.
 * @returns {{ surveyType: string, openTime: Date }}
 */
export function getNextWindow(group, simulatedNow) {
  const now = new Date(simulatedNow);
  const surveyTypes = ['M', 'A', 'E'];

  // Check remaining windows today
  for (const st of surveyTypes) {
    const { openTime } = getWindowTimes(group, st, now);
    if (openTime > now) {
      return { surveyType: st, openTime };
    }
  }

  // All today's windows have passed → return tomorrow's first window
  const tomorrow = addDays(startOfDay(now), 1);
  const { openTime } = getWindowTimes(group, surveyTypes[0], tomorrow);
  return { surveyType: surveyTypes[0], openTime };
}

/**
 * Checks whether a specific window is currently open.
 *
 * @param {string} group        - 'A', 'B', or 'C'
 * @param {string} surveyType   - 'M', 'A', or 'E'
 * @param {Date}   simulatedNow - Current simulated time.
 * @returns {boolean}
 */
export function isWindowOpen(group, surveyType, simulatedNow) {
  const current = getCurrentWindow(group, simulatedNow);
  return current !== null && current.surveyType === surveyType;
}

/* ────────────────────────────────────────────────────────
 * Formatting
 * ──────────────────────────────────────────────────────── */

/**
 * Formats a Date as 'h:mm a' (e.g. '7:00 AM').
 *
 * @param {Date} date - Date to format.
 * @returns {string}
 */
export function formatWindowTime(date) {
  return format(date, 'h:mm a');
}
