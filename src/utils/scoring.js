/**
 * Scoring utilities for MindTrace baseline assessments.
 *
 * Includes MEQ-19 chronotype scoring, group assignment,
 * wake-time conflict checking, and generic Likert totaling.
 */

/* ────────────────────────────────────────────────────────
 * MEQ-19 (Horne & Östberg, 1976)
 *
 * Each sub-array maps 0-based option index → score.
 * Total range: 16–86.
 * ──────────────────────────────────────────────────────── */
const MEQ_WEIGHTS = [
  [5, 4, 3, 2, 1],       // Q1  Wake time preference           (5 options)
  [5, 4, 3, 2, 1],       // Q2  Bedtime preference             (5 options)
  [4, 3, 2, 1],           // Q3  Alarm dependency               (4 options)
  [1, 2, 3, 4],           // Q4  Ease of getting up             (4 options)
  [1, 2, 3, 4],           // Q5  Morning alertness              (4 options)
  [1, 2, 3, 4],           // Q6  Morning appetite               (4 options)
  [1, 2, 3, 4],           // Q7  Morning tiredness              (4 options)
  [4, 3, 2, 1],           // Q8  Free-day bedtime shift         (4 options)
  [4, 3, 2, 1],           // Q9  7–8 AM exercise performance    (4 options)
  [5, 4, 3, 2, 1],       // Q10 Evening tiredness time         (5 options)
  [6, 4, 2, 0],           // Q11 Peak performance test time     (4 options)
  [0, 2, 3, 5],           // Q12 Tiredness at 11 PM             (4 options)
  [4, 3, 2, 1],           // Q13 Later bedtime → next morning   (4 options)
  [1, 2, 3, 4],           // Q14 Night-watch sleep strategy     (4 options)
  [4, 3, 2, 1],           // Q15 Hard physical work time        (4 options)
  [1, 2, 3, 4],           // Q16 10–11 PM exercise performance  (4 options)
  [1, 5, 4, 3, 2, 1],    // Q17 Five consecutive work hours    (6 options)
  [1, 5, 4, 3, 2, 1],    // Q18 Feeling-best peak time         (6 options)
  [6, 4, 2, 0],           // Q19 Self-type classification       (4 options)
];

/**
 * Scores the 19-item Morningness–Eveningness Questionnaire
 * (Horne & Östberg, 1976).
 *
 * @param {number[]} answers - Array of 19 selected option indices (0-based).
 * @returns {{ total: number, group: string, label: string }}
 *   - total: summed MEQ score (range 16–86)
 *   - group: 'A' (Early), 'B' (Intermediate), or 'C' (Late)
 *   - label: human-readable chronotype label
 * @throws {Error} If answers length !== 19 or any index is out of range.
 */
export function scoreMEQ13(answers) {
  // Accept both 13-length (legacy) and 19-length arrays; prefer 19.
  const expected = 19;
  if (!Array.isArray(answers) || answers.length !== expected) {
    throw new Error(`scoreMEQ expects exactly ${expected} answers, got ${answers?.length ?? 0}`);
  }

  let total = 0;

  for (let i = 0; i < expected; i++) {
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
 * Assigns a chronotype group based on MEQ-19 total score.
 *
 * MEQ-19 five-category → three-group mapping:
 *
 * | MEQ-19 score | H&Ö Category         | App Group |
 * |--------------|----------------------|-----------|
 * | 70–86        | Definite Morning     | A (Early) |
 * | 59–69        | Moderate Morning     | A (Early) |
 * | 42–58        | Neither (Intermediate)| B (Intermediate) |
 * | 31–41        | Moderate Evening     | C (Late)  |
 * | 16–30        | Definite Evening     | C (Late)  |
 *
 * @param {number} meqTotal - Summed MEQ-19 score (16–86).
 * @returns {{ group: string, label: string }}
 */
export function assignChronotypeGroup(meqTotal) {
  if (meqTotal >= 59) {
    return { group: 'A', label: 'Early Bird' };
  }
  if (meqTotal >= 42) {
    return { group: 'B', label: 'Middle Ground' };
  }
  return { group: 'C', label: 'Night Owl' };
}

/**
 * Checks whether a participant's typical wake time conflicts with
 * their assigned chronotype group.
 *
 * Conflict rules (calibrated to MEQ-19 cutoffs):
 *   - Group A (Early Bird, score ≥ 59) but typically wakes at or after 09:30
 *   - Group C (Night Owl, score ≤ 41) but typically wakes before 07:00
 *
 * @param {number} meqTotal          - MEQ-19 total score.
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

  // Group A conflict: wake at or after 09:30
  if (group === 'A' && (hour > 9 || (hour === 9 && minute >= 30))) {
    return true;
  }

  // Group C conflict: wake before 07:00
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
