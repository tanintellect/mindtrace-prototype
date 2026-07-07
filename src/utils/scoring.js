/**
 * Scoring utilities for MindTrace baseline assessments.
 *
 * Includes MEQ-13 chronotype scoring, group assignment,
 * wake-time conflict checking, and generic Likert totaling.
 */

/* ────────────────────────────────────────────────────────
 * MEQ-13 Scoring Weights
 *
 * Standard reduced Morningness–Eveningness Questionnaire.
 * Each sub-array maps 0-based option index → score.
 * ──────────────────────────────────────────────────────── */
const MEQ_WEIGHTS = [
  [5, 4, 3, 2, 1],       // Item 1  (5 options)
  [4, 3, 2, 1],           // Item 2  (4 options)
  [5, 4, 3, 2, 1],       // Item 3  (5 options)
  [1, 2, 3, 4, 5, 6],    // Item 4  (6 options)
  [1, 2, 3, 4, 5],       // Item 5  (5 options)
  [5, 4, 3, 2, 1],       // Item 6  (5 options)
  [4, 3, 2, 1],           // Item 7  (4 options)
  [5, 4, 3, 2, 1],       // Item 8  (5 options)
  [6, 4, 2, 0],           // Item 9  (4 options)
  [5, 4, 3, 2, 1],       // Item 10 (5 options)
  [5, 4, 3, 2, 1],       // Item 11 (5 options)
  [4, 3, 2, 1],           // Item 12 (4 options)
  [5, 4, 3, 2, 1],       // Item 13 (5 options)
];

/**
 * Scores the 13-item Morningness–Eveningness Questionnaire.
 *
 * @param {number[]} answers - Array of 13 selected option indices (0-based).
 * @returns {{ total: number, group: string, label: string }}
 *   - total: summed MEQ score
 *   - group: 'A' (Early Bird), 'B' (Middle Ground), or 'C' (Night Owl)
 *   - label: human-readable chronotype label
 * @throws {Error} If answers length !== 13 or any index is out of range.
 */
export function scoreMEQ13(answers) {
  if (!Array.isArray(answers) || answers.length !== 13) {
    throw new Error(`scoreMEQ13 expects exactly 13 answers, got ${answers?.length ?? 0}`);
  }

  let total = 0;

  for (let i = 0; i < 13; i++) {
    const idx = answers[i];
    const weights = MEQ_WEIGHTS[i];

    if (idx < 0 || idx >= weights.length) {
      throw new Error(
        `Answer index ${idx} out of range for item ${i + 1} (max ${weights.length - 1})`
      );
    }

    total += weights[idx];
  }

  const { group, label } = assignChronotypeGroup(total);
  return { total, group, label };
}

/**
 * Assigns a chronotype group based on MEQ total score.
 *
 * | Total       | Group | Label          |
 * |-------------|-------|----------------|
 * | ≥ 44        | A     | Early Bird     |
 * | 23 – 43     | B     | Middle Ground  |
 * | ≤ 22        | C     | Night Owl      |
 *
 * @param {number} meqTotal - Summed MEQ-13 score.
 * @returns {{ group: string, label: string }}
 */
export function assignChronotypeGroup(meqTotal) {
  if (meqTotal >= 44) {
    return { group: 'A', label: 'Early Bird' };
  }
  if (meqTotal >= 23) {
    return { group: 'B', label: 'Middle Ground' };
  }
  return { group: 'C', label: 'Night Owl' };
}

/**
 * Checks whether a participant's typical wake time conflicts with
 * their assigned chronotype group.
 *
 * Conflict rules:
 *   - Group A (Early Bird) but typically wakes at or after 10:00
 *   - Group C (Night Owl) but typically wakes before 07:00
 *
 * @param {number} meqTotal          - MEQ-13 total score.
 * @param {string} group             - Assigned group ('A', 'B', or 'C').
 * @param {string} typicalWakeTimeStr - Wake time as 'HH:MM' (24-hour format).
 * @returns {boolean} True if there is a conflict.
 */
export function checkWakeTimeConflict(meqTotal, group, typicalWakeTimeStr) {
  if (!typicalWakeTimeStr || typeof typicalWakeTimeStr !== 'string') {
    return false;
  }

  const parts = typicalWakeTimeStr.split(':');
  const hour = parseInt(parts[0], 10);
  const minute = parseInt(parts[1], 10);

  if (isNaN(hour) || isNaN(minute)) {
    return false;
  }

  // Group A conflict: wake hour >= 10 (i.e. waking at 10:00 or later)
  if (group === 'A' && hour >= 10) {
    return true;
  }

  // Group C conflict: wake hour < 7 (i.e. waking before 07:00)
  if (group === 'C' && hour < 7) {
    return true;
  }

  return false;
}

/**
 * Sums an array of numeric Likert-scale responses.
 *
 * Useful for IUS-12, RRS-10, IPS-3, and any other summed-score instrument.
 *
 * @param {number[]} answers            - Array of numeric responses.
 * @param {number}   [minPerItem=1]     - Minimum valid value per item (for documentation; not clamped).
 * @param {number}   [maxPerItem=5]     - Maximum valid value per item (for documentation; not clamped).
 * @returns {number} Summed total.
 */
export function scoreLikertTotal(answers, minPerItem = 1, maxPerItem = 5) {
  if (!Array.isArray(answers)) {
    return 0;
  }
  return answers.reduce((sum, val) => sum + (Number(val) || 0), 0);
}
