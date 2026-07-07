import Dexie from 'dexie';

const db = new Dexie('MindTraceDB');

db.version(1).stores({
  participants: 'participantCode, uuidToken, groupAssignment, enrollmentDate',
  baselineScores: 'participantCode',
  emaResponses: '++id, participantCode, [participantCode+studyDay+surveyType], studyDay, surveyType',
  complianceLog: '++id, participantCode, [participantCode+studyDay+surveyType], studyDay',
  exitResponses: 'participantCode',
  withdrawalLog: '++id, participantCode',
  groupOverrideLog: '++id, participantCode'
});

export default db;
