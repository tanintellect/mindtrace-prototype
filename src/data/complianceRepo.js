import db from './db.js';

/**
 * Logs a compliance entry for a specific survey window.
 * @param {Object} data - { participantCode, studyDay, surveyType, status }
 *   status: 'submitted' | 'missed' | 'partial' | 'disrupted'
 * @returns {Promise<number>} The auto-increment id.
 */
export async function logCompliance(data) {
  // Upsert: check if entry already exists for this participant/day/survey
  const existing = await db.complianceLog
    .where('[participantCode+studyDay+surveyType]')
    .equals([data.participantCode, data.studyDay, data.surveyType])
    .first();

  const record = {
    participantCode: data.participantCode,
    studyDay: data.studyDay,
    surveyType: data.surveyType,
    status: data.status,
    timestamp: new Date().toISOString()
  };

  if (existing) {
    record.id = existing.id;
  }

  return db.complianceLog.put(record);
}

/**
 * Gets all compliance entries for a participant.
 * @param {string} participantCode
 * @returns {Promise<Array>}
 */
export async function getComplianceForParticipant(participantCode) {
  return db.complianceLog
    .where('participantCode')
    .equals(participantCode)
    .toArray();
}

/**
 * Calculates compliance percentage: submitted entries / 42 total possible * 100.
 * (14 days × 3 surveys per day = 42)
 * @param {string} participantCode
 * @returns {Promise<number>} Percentage (0-100).
 */
export async function getCompliancePercentage(participantCode) {
  const entries = await db.complianceLog
    .where('participantCode')
    .equals(participantCode)
    .toArray();

  const submittedCount = entries.filter(e => e.status === 'submitted' || e.status === 'disrupted').length;
  return Math.round((submittedCount / 42) * 100);
}

/**
 * Builds a daily compliance grid for dashboard display.
 * @param {string} participantCode
 * @returns {Promise<Object>} e.g. { 1: { M: 'submitted', A: 'missed', E: 'submitted' }, 2: { ... }, ... }
 */
export async function getDailyComplianceGrid(participantCode) {
  const entries = await db.complianceLog
    .where('participantCode')
    .equals(participantCode)
    .toArray();

  const grid = {};

  for (const entry of entries) {
    const day = entry.studyDay;
    if (!grid[day]) {
      grid[day] = {};
    }
    grid[day][entry.surveyType] = entry.status;
  }

  return grid;
}

/**
 * Returns the compliance band and associated color for a given percentage.
 * @param {number} percentage - Compliance percentage (0-100).
 * @returns {{ band: string, color: string }}
 */
export function getComplianceBand(percentage) {
  if (percentage >= 90) {
    return { band: 'full', color: 'success' };
  }
  if (percentage >= 70) {
    return { band: 'good', color: 'good-success' };
  }
  if (percentage >= 50) {
    return { band: 'at-risk', color: 'warning' };
  }
  return { band: 'insufficient', color: 'danger' };
}
