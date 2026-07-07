import db from './db.js';

/**
 * Logs a participant withdrawal and purges all their data.
 * The withdrawal log entry is the ONLY record that persists.
 * @param {string} participantCode
 * @returns {Promise<number>} The withdrawal log entry id.
 */
export async function logWithdrawal(participantCode) {
  // Create the withdrawal log entry first
  const logId = await db.withdrawalLog.add({
    participantCode,
    withdrawalTimestamp: new Date().toISOString(),
    dataDeletionConfirmed: true
  });

  // Mark participant as withdrawn (if record still exists)
  await db.participants.update(participantCode, { withdrawn: true });

  // Purge all participant data from every table except withdrawalLog
  await db.emaResponses
    .where('participantCode')
    .equals(participantCode)
    .delete();

  await db.complianceLog
    .where('participantCode')
    .equals(participantCode)
    .delete();

  await db.groupOverrideLog
    .where('participantCode')
    .equals(participantCode)
    .delete();

  await db.baselineScores.delete(participantCode);
  await db.exitResponses.delete(participantCode);
  await db.participants.delete(participantCode);

  return logId;
}

/**
 * Gets all withdrawal log entries.
 * @returns {Promise<Array>}
 */
export async function getWithdrawalLog() {
  return db.withdrawalLog.toArray();
}

/**
 * Wipes the entire database and re-opens it (Dev Mode reset).
 * @returns {Promise<void>}
 */
export async function deleteAllData() {
  await db.delete();
  await db.open();
}
