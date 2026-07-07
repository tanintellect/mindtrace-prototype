import db from './db.js';

/**
 * Saves exit survey responses for a participant.
 * @param {Object} data - { participantCode, PPS12_total, PPS12_items,
 *   optionalText1, optionalText2, optionalText3, submissionTimestamp }
 * @returns {Promise<string>} The participantCode.
 */
export async function saveExitResponses(data) {
  const record = {
    participantCode: data.participantCode,
    PPS12_total: data.PPS12_total,
    PPS12_items: data.PPS12_items || [],
    optionalText1: data.optionalText1 || '',
    optionalText2: data.optionalText2 || '',
    optionalText3: data.optionalText3 || '',
    submissionTimestamp: data.submissionTimestamp || new Date().toISOString()
  };
  await db.exitResponses.put(record);
  return record.participantCode;
}

/**
 * Gets exit survey responses for a participant.
 * @param {string} participantCode
 * @returns {Promise<Object|undefined>} The exit responses or undefined.
 */
export async function getExitResponses(participantCode) {
  return db.exitResponses.get(participantCode);
}
