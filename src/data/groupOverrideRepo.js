import db from './db.js';

/**
 * Logs a group override and updates the participant's groupAssignment.
 * @param {Object} data - { participantCode, previousGroup, newGroup, timestamp, reason }
 * @returns {Promise<number>} The auto-increment id of the log entry.
 */
export async function logGroupOverride({ participantCode, previousGroup, newGroup, timestamp, reason }) {
  // Log the override
  const logId = await db.groupOverrideLog.add({
    participantCode,
    previousGroup,
    newGroup,
    timestamp: timestamp || new Date().toISOString(),
    reason: reason || ''
  });

  // Update the participant's group assignment and clear the conflict flag
  await db.participants.update(participantCode, {
    groupAssignment: newGroup,
    conflictFlag: false
  });

  return logId;
}

/**
 * Gets all group override entries for a specific participant.
 * @param {string} participantCode
 * @returns {Promise<Array>}
 */
export async function getOverridesForParticipant(participantCode) {
  return db.groupOverrideLog
    .where('participantCode')
    .equals(participantCode)
    .toArray();
}

/**
 * Gets all group override entries across all participants.
 * @returns {Promise<Array>}
 */
export async function getAllOverrides() {
  return db.groupOverrideLog.toArray();
}
