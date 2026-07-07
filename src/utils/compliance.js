/**
 * Compliance calculation utilities for MindTrace.
 *
 * Compliance is determined by the ratio of submitted surveys to total
 * possible surveys (default 42 = 3 per day × 14 days).
 */

/**
 * Calculates compliance percentage and band.
 *
 * Bands:
 *   - Full:         90–100%  → 'full',         colorToken 'success'
 *   - Good:         70–89%   → 'good',          colorToken 'success'
 *   - At-risk:      50–69%   → 'at-risk',       colorToken 'warning'
 *   - Insufficient: < 50%    → 'insufficient',  colorToken 'danger'
 *
 * @param {number} submittedCount - Number of surveys successfully submitted.
 * @param {number} [totalPossible=42] - Total expected surveys.
 * @returns {{ percentage: number, band: string, colorToken: string }}
 */
export function calculateCompliance(submittedCount, totalPossible = 42) {
  const percentage = totalPossible > 0
    ? Math.round((submittedCount / totalPossible) * 100)
    : 0;

  let band;
  let colorToken;

  if (percentage >= 90) {
    band = 'full';
    colorToken = 'success';
  } else if (percentage >= 70) {
    band = 'good';
    colorToken = 'good-success';
  } else if (percentage >= 50) {
    band = 'at-risk';
    colorToken = 'warning';
  } else {
    band = 'insufficient';
    colorToken = 'danger';
  }

  return { percentage, band, colorToken };
}

/**
 * Returns a Tailwind text-color class for the given compliance band.
 *
 * @param {string} band - One of 'full', 'good', 'at-risk', 'insufficient'.
 * @returns {string} Tailwind class name.
 */
export function getComplianceColorClass(band) {
  switch (band) {
    case 'full':
      return 'text-success';
    case 'good':
      return 'text-success/80';
    case 'at-risk':
      return 'text-warning';
    case 'insufficient':
      return 'text-danger';
    default:
      return 'text-success';
  }
}

/**
 * Returns a Tailwind background-color class for the given compliance band.
 *
 * @param {string} band - One of 'full', 'good', 'at-risk', 'insufficient'.
 * @returns {string} Tailwind class name.
 */
export function getComplianceBgClass(band) {
  switch (band) {
    case 'full':
      return 'bg-success';
    case 'good':
      return 'bg-success/80';
    case 'at-risk':
      return 'bg-warning';
    case 'insufficient':
      return 'bg-danger';
    default:
      return 'bg-success';
  }
}
