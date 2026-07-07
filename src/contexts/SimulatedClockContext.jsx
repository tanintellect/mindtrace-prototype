import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';

/* ─────────────────────── localStorage keys ─────────────────────── */
const LS_TIME_SCALE     = 'mindtrace_timeScale';
const LS_MANUAL_OVERRIDE = 'mindtrace_manualOverride';
const LS_SIM_START       = 'mindtrace_simStart';
const LS_REAL_START      = 'mindtrace_realStart';

/* ─────────────────────── helpers ─────────────────────── */
function readNum(key) {
  try {
    const v = localStorage.getItem(key);
    return v !== null ? Number(v) : null;
  } catch {
    return null;
  }
}

function writeNum(key, value) {
  try {
    if (value === null || value === undefined) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, String(value));
    }
  } catch { /* quota errors etc. */ }
}

/* ─────────────────────── context ─────────────────────── */
const SimulatedClockContext = createContext(null);

/**
 * SimulatedClockProvider
 *
 * Wraps the app to provide a single source of "now" that can be
 * scaled (fast-forward), manually overridden, or jumped to a
 * specific study day. State persists across refreshes via localStorage.
 */
export function SimulatedClockProvider({ children }) {
  /* --- initialise from localStorage or fresh defaults --- */
  const [realStartTimestamp, setRealStartTimestamp] = useState(
    () => readNum(LS_REAL_START) ?? Date.now()
  );
  const [simulatedStartTimestamp, setSimulatedStartTimestamp] = useState(
    () => readNum(LS_SIM_START) ?? Date.now()
  );
  const [timeScale, setTimeScaleState] = useState(
    () => readNum(LS_TIME_SCALE) ?? 1
  );
  const [manualOverrideTimestamp, setManualOverrideState] = useState(
    () => readNum(LS_MANUAL_OVERRIDE)
  );

  /* Persist changes to localStorage whenever they change */
  useEffect(() => { writeNum(LS_REAL_START, realStartTimestamp); }, [realStartTimestamp]);
  useEffect(() => { writeNum(LS_SIM_START, simulatedStartTimestamp); }, [simulatedStartTimestamp]);
  useEffect(() => { writeNum(LS_TIME_SCALE, timeScale); }, [timeScale]);
  useEffect(() => { writeNum(LS_MANUAL_OVERRIDE, manualOverrideTimestamp); }, [manualOverrideTimestamp]);

  /* --- core time calculation --- */
  const getSimulatedNow = useCallback(() => {
    if (manualOverrideTimestamp !== null && manualOverrideTimestamp !== undefined) {
      return new Date(manualOverrideTimestamp);
    }
    const elapsed = (Date.now() - realStartTimestamp) * timeScale;
    return new Date(simulatedStartTimestamp + elapsed);
  }, [manualOverrideTimestamp, realStartTimestamp, simulatedStartTimestamp, timeScale]);

  /* --- auto-updating "simulatedNow" on an interval --- */
  const [simulatedNow, setSimulatedNow] = useState(() => getSimulatedNow());
  const getSimulatedNowRef = useRef(getSimulatedNow);
  useEffect(() => { getSimulatedNowRef.current = getSimulatedNow; }, [getSimulatedNow]);

  useEffect(() => {
    // Tick interval adapts to time scale:
    //   faster scale → shorter interval (min 100 ms)
    //   normal / slow scale → max 2 000 ms
    const intervalMs = Math.max(100, Math.min(2000, 1000 / timeScale));
    const id = setInterval(() => {
      setSimulatedNow(getSimulatedNowRef.current());
    }, intervalMs);
    // Immediately sync on mount / scale change
    setSimulatedNow(getSimulatedNowRef.current());
    return () => clearInterval(id);
  }, [timeScale, manualOverrideTimestamp, realStartTimestamp, simulatedStartTimestamp]);

  /* --- mutators --- */

  /** Set the time-scale multiplier (e.g. 60 = 1 real second → 1 simulated minute). */
  const setTimeScale = useCallback((scale) => {
    const s = Math.max(0.01, Number(scale) || 1);
    // When changing scale, we "re-anchor": capture current simulated time
    // as the new simulatedStart, and reset realStart to now.
    const currentSim = getSimulatedNowRef.current().getTime();
    setRealStartTimestamp(Date.now());
    setSimulatedStartTimestamp(currentSim);
    setTimeScaleState(s);
  }, []);

  /** Override the clock to a fixed point in time. Accepts Date or ms-timestamp. */
  const setManualOverride = useCallback((dateOrTimestamp) => {
    const ts = dateOrTimestamp instanceof Date ? dateOrTimestamp.getTime() : Number(dateOrTimestamp);
    setManualOverrideState(ts);
  }, []);

  /** Clear the manual override so the scaled clock resumes. */
  const clearManualOverride = useCallback(() => {
    setManualOverrideState(null);
  }, []);

  /** Reset the clock to real-world defaults. */
  const resetClock = useCallback(() => {
    const now = Date.now();
    setRealStartTimestamp(now);
    setSimulatedStartTimestamp(now);
    setTimeScaleState(1);
    setManualOverrideState(null);
  }, []);

  /** Set the simulated start timestamp. Accepts Date or ms-timestamp. */
  const setSimulatedStart = useCallback((date) => {
    const ts = date instanceof Date ? date.getTime() : Number(date);
    setRealStartTimestamp(Date.now());
    setSimulatedStartTimestamp(ts);
  }, []);

  /**
   * Jump the clock to a specific study day and time.
   *
   * Day boundary is 04:00, so Day 1 starts at 04:00 the day after enrollment.
   *
   * @param {Date|string} enrollmentDate - enrollment date
   * @param {number} dayNumber           - study day (1-based)
   * @param {number} hour                - hour (0-23)
   * @param {number} minute              - minute (0-59)
   */
  const jumpToStudyDay = useCallback((enrollmentDate, dayNumber, hour = 8, minute = 0) => {
    const enrollment = new Date(enrollmentDate);
    // Day 1 boundary = enrollment calendar date + 1 day at 04:00
    // Day N boundary = enrollment calendar date + N days at 04:00
    const base = new Date(enrollment);
    base.setHours(0, 0, 0, 0);             // start of enrollment calendar day
    base.setDate(base.getDate() + dayNumber); // move forward dayNumber days
    base.setHours(hour, minute, 0, 0);      // set desired time

    setManualOverrideState(base.getTime());
  }, []);

  /* --- context value --- */
  const value = {
    simulatedNow,
    getSimulatedNow,
    timeScale,
    setTimeScale,
    setManualOverride,
    clearManualOverride,
    resetClock,
    setSimulatedStart,
    jumpToStudyDay
  };

  return (
    <SimulatedClockContext.Provider value={value}>
      {children}
    </SimulatedClockContext.Provider>
  );
}

/* ─────────────────────── hooks ─────────────────────── */

/**
 * Returns the full simulated-clock context.
 * Must be used inside a `<SimulatedClockProvider>`.
 */
export function useSimulatedClock() {
  const ctx = useContext(SimulatedClockContext);
  if (!ctx) {
    throw new Error('useSimulatedClock must be used within a SimulatedClockProvider');
  }
  return ctx;
}

/**
 * Convenience hook – returns only the auto-updating `simulatedNow` Date.
 */
export function useSimulatedNow() {
  return useSimulatedClock().simulatedNow;
}
