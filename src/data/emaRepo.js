import db from './db.js';

/**
 * Saves or updates an EMA response record.
 * Uses compound index [participantCode+studyDay+surveyType] for upsert logic.
 * @param {Object} data - EMA response data.
 * @returns {Promise<number>} The auto-increment id of the record.
 */
export async function saveEmaResponse(data) {
  // Check if a response already exists for this participant/day/survey combo
  const existing = await db.emaResponses
    .where('[participantCode+studyDay+surveyType]')
    .equals([data.participantCode, data.studyDay, data.surveyType])
    .first();

  const record = {
    participantCode: data.participantCode,
    studyDay: data.studyDay,
    surveyType: data.surveyType,
    windowOpenTime: data.windowOpenTime || null,
    submissionTime: data.submissionTime || null,
    itemValues: data.itemValues || {},
    disruptedFlag: data.disruptedFlag ?? false,
    partialFlag: data.partialFlag ?? false,
    completed: data.completed ?? false
  };

  if (existing) {
    record.id = existing.id;
  }

  return db.emaResponses.put(record);
}

/**
 * Gets a specific EMA response via the compound index.
 * @param {string} participantCode
 * @param {number} studyDay
 * @param {string} surveyType - 'M' | 'A' | 'E'
 * @returns {Promise<Object|undefined>}
 */
export async function getEmaResponse(participantCode, studyDay, surveyType) {
  return db.emaResponses
    .where('[participantCode+studyDay+surveyType]')
    .equals([participantCode, studyDay, surveyType])
    .first();
}

/**
 * Gets all EMA responses for a participant.
 * @param {string} participantCode
 * @returns {Promise<Array>}
 */
export async function getAllEmaResponses(participantCode) {
  return db.emaResponses
    .where('participantCode')
    .equals(participantCode)
    .toArray();
}

/**
 * Gets all EMA responses for a participant on a specific study day.
 * @param {string} participantCode
 * @param {number} studyDay
 * @returns {Promise<Array>}
 */
export async function getEmaResponsesForDay(participantCode, studyDay) {
  return db.emaResponses
    .where('[participantCode+studyDay+surveyType]')
    .between(
      [participantCode, studyDay, Dexie.minKey],
      [participantCode, studyDay, Dexie.maxKey]
    )
    .toArray();
}

/**
 * Gets EMA responses for the last N days relative to currentDay.
 * @param {string} participantCode
 * @param {number} lastNDays - Number of days to look back.
 * @param {number} currentDay - The current study day.
 * @returns {Promise<Array>}
 */
export async function getRecentEmaResponses(participantCode, lastNDays, currentDay) {
  const startDay = Math.max(1, currentDay - lastNDays + 1);
  return db.emaResponses
    .where('[participantCode+studyDay+surveyType]')
    .between(
      [participantCode, startDay, Dexie.minKey],
      [participantCode, currentDay, Dexie.maxKey]
    )
    .toArray();
}

/**
 * Updates a partial/in-progress response by its auto-increment id.
 * @param {number} id - The record id.
 * @param {Object} updates - Fields to update.
 * @returns {Promise<number>} 1 if updated, 0 if not found.
 */
export async function updatePartialResponse(id, updates) {
  return db.emaResponses.update(id, updates);
}

/**
 * Gets a started-but-incomplete survey for resume functionality.
 * @param {string} participantCode
 * @param {number} studyDay
 * @param {string} surveyType - 'M' | 'A' | 'E'
 * @returns {Promise<Object|undefined>} The in-progress response or undefined.
 */
export async function getInProgressSurvey(participantCode, studyDay, surveyType) {
  const response = await db.emaResponses
    .where('[participantCode+studyDay+surveyType]')
    .equals([participantCode, studyDay, surveyType])
    .first();

  if (response && !response.completed) {
    return response;
  }
  return undefined;
}
