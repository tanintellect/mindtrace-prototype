import db from './db.js';

/**
 * Saves baseline assessment scores for a participant.
 * @param {Object} data - Baseline scores including participantCode, MEQ_total,
 *   chronotypeGroup, IUS12_total, RRS10_total, IPS3_total,
 *   typicalWakeTime, typicalSleepTime, wakeTimeConflict.
 * @returns {Promise<string>} The participantCode.
 */
export async function saveBaselineScores(data) {
  const record = {
    participantCode: data.participantCode,
    MEQ_total: data.MEQ_total,
    chronotypeGroup: data.chronotypeGroup,
    IUS12_total: data.IUS12_total,
    RRS10_total: data.RRS10_total,
    IPS3_total: data.IPS3_total,
    typicalWakeTime: data.typicalWakeTime,
    typicalSleepTime: data.typicalSleepTime,
    wakeTimeConflict: data.wakeTimeConflict
  };
  await db.baselineScores.put(record);
  return record.participantCode;
}

/**
 * Gets baseline scores for a participant.
 * @param {string} participantCode - The participant code.
 * @returns {Promise<Object|undefined>} The baseline scores or undefined.
 */
export async function getBaselineScores(participantCode) {
  return db.baselineScores.get(participantCode);
}
