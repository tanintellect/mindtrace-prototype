import db from './db.js';

/**
 * Creates a new participant record.
 * @param {Object} data - Participant data (must include participantCode).
 * @returns {Promise<string>} The participantCode of the created record.
 */
export async function createParticipant(data) {
  const record = {
    participantCode: data.participantCode,
    uuidToken: data.uuidToken || crypto.randomUUID(),
    yearMbbs: data.yearMbbs || null,
    age: data.age || null,
    gender: data.gender || null,
    groupAssignment: data.groupAssignment || null,
    enrollmentDate: data.enrollmentDate || new Date().toISOString(),
    consentTimestamp: data.consentTimestamp || new Date().toISOString(),
    baselineComplete: data.baselineComplete ?? false,
    studyComplete: data.studyComplete ?? false,
    withdrawn: data.withdrawn ?? false
  };
  await db.participants.put(record);
  return record.participantCode;
}

/**
 * Gets the first non-withdrawn participant (single-user local prototype).
 * @returns {Promise<Object|undefined>} The active participant or undefined.
 */
export async function getActiveParticipant() {
  const code = typeof window !== 'undefined' ? localStorage.getItem('mindtrace_activeCode') : null;
  if (!code) return undefined;
  const p = await db.participants.get(code);
  if (p && !p.withdrawn) return p;
  return undefined;
}

/**
 * Gets a participant by their code.
 * @param {string} code - The participant code.
 * @returns {Promise<Object|undefined>} The participant record or undefined.
 */
export async function getParticipantByCode(code) {
  return db.participants.get(code);
}

/**
 * Gets all participant records.
 * @returns {Promise<Array>} All participant records.
 */
export async function getAllParticipants() {
  return db.participants.toArray();
}

/**
 * Updates a participant record by code.
 * @param {string} code - The participant code.
 * @param {Object} updates - Fields to update.
 * @returns {Promise<number>} 1 if updated, 0 if not found.
 */
export async function updateParticipant(code, updates) {
  return db.participants.update(code, updates);
}

/**
 * Deletes a participant record by code.
 * @param {string} code - The participant code.
 * @returns {Promise<void>}
 */
export async function deleteParticipant(code) {
  return db.participants.delete(code);
}

/**
 * Generates a unique participant code in 'RUM-XXXX' format.
 * Checks for collisions against existing records.
 * @returns {Promise<string>} A unique participant code.
 */
export async function generateParticipantCode() {
  let code;
  let exists = true;

  while (exists) {
    const digits = String(Math.floor(1000 + Math.random() * 9000));
    code = `RUM-${digits}`;
    const existing = await db.participants.get(code);
    exists = !!existing;
  }

  return code;
}
