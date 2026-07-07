import { v4 as uuidv4 } from 'uuid';
import { addDays, subDays, startOfDay } from 'date-fns';

import db from './db.js';
import { createParticipant, generateParticipantCode } from './participantRepo.js';
import { saveBaselineScores } from './baselineRepo.js';
import { assignChronotypeGroup, checkWakeTimeConflict } from '../utils/scoring.js';
import { getStudyDay, WINDOWS } from '../utils/windowLogic.js';

/* ────────────────────────────────────────────────────────
 * Constants
 * ──────────────────────────────────────────────────────── */

const GENDERS = ['Male', 'Female', 'Non-binary', 'Prefer not to say'];
const SURVEY_TYPES = ['M', 'A', 'E'];

/* ────────────────────────────────────────────────────────
 * Helper: random utilities
 * ──────────────────────────────────────────────────────── */

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomTimeStr(hourMin, hourMax) {
  const h = randInt(hourMin, hourMax);
  const m = randInt(0, 59);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/* ────────────────────────────────────────────────────────
 * EMA response generation
 * ──────────────────────────────────────────────────────── */

/**
 * Generates a single EMA response record with plausible fake data.
 *
 * @param {string} participantCode
 * @param {number} studyDay
 * @param {string} surveyType - 'M', 'A', or 'E'
 * @param {string} group - Chronotype group 'A', 'B', or 'C'
 * @param {Date}   refDate - Reference date for this study day
 * @returns {Object|null} EMA record or null if "missed"
 */
function generateEmaResponse(participantCode, studyDay, surveyType, group, refDate) {
  const roll = Math.random();

  // ~15% missed
  if (roll < 0.15) {
    return null;
  }

  // ~10% partial (some items missing)
  const isPartial = roll < 0.25;
  const itemValues = {};

  if (surveyType === 'M') {
    if (!isPartial || Math.random() > 0.3) itemValues.morning_rest = randInt(1, 7);
    if (!isPartial || Math.random() > 0.3) itemValues.morning_rum = randInt(1, 7);
    if (!isPartial || Math.random() > 0.3) itemValues.morning_motiv = randInt(1, 7);
    if (!isPartial || Math.random() > 0.3) itemValues.morning_waketime = randomTimeStr(5, 10);
  } else if (surveyType === 'A') {
    if (!isPartial || Math.random() > 0.3) itemValues.afternoon_rum = randInt(1, 7);
    if (!isPartial || Math.random() > 0.3) itemValues.afternoon_IU = randInt(1, 7);
    
    const binaryProc = pick(['Yes', 'No', 'N/A']);
    if (!isPartial || Math.random() > 0.3) {
      itemValues.afternoon_proc_binary = binaryProc;
      if (binaryProc === 'Yes') {
        itemValues.afternoon_proc_hrs = pick(['<1hr', '1–2hrs', '2–4hrs', '4+hrs']);
      }
    }
    
    if (!isPartial || Math.random() > 0.3) itemValues.afternoon_SMuse = randInt(1, 7);
    if (!isPartial || Math.random() > 0.3) itemValues.afternoon_SMR = randInt(1, 7);
    if (!isPartial || Math.random() > 0.3) itemValues.afternoon_focus = randInt(1, 7);
  } else if (surveyType === 'E') {
    if (!isPartial || Math.random() > 0.3) itemValues.evening_rum_daily = randInt(1, 7);
    if (!isPartial || Math.random() > 0.3) itemValues.evening_proc_daily = randInt(1, 7);
    if (!isPartial || Math.random() > 0.3) itemValues.evening_IU_daily = randInt(1, 7);
    if (!isPartial || Math.random() > 0.3) itemValues.evening_timesat = randInt(1, 7);
    if (!isPartial || Math.random() > 0.3) itemValues.evening_sleeptime = randomTimeStr(21, 23);
    if (!isPartial || Math.random() > 0.5) itemValues.evening_freetext = 'Had a busy day of lectures and studying.';
  }

  // Window times for submission timestamp
  const windowHours = WINDOWS[group]?.[surveyType] || [8, 11];
  const submitHour = randInt(windowHours[0], Math.min(windowHours[1] - 1, 23));
  const submitMinute = randInt(0, 59);

  const submittedAt = new Date(refDate);
  submittedAt.setHours(submitHour, submitMinute, randInt(0, 59), 0);

  // ~10% disrupted
  const disrupted = Math.random() < 0.10;
  if (surveyType === 'E' && disrupted) {
    itemValues._disruptionReasons = [pick(['Exam', 'Travel', 'Illness', 'Festival'])];
  }

  return {
    participantCode,
    studyDay,
    surveyType,
    windowOpenTime: new Date(refDate).toISOString(), // rough window open estimate
    submissionTime: submittedAt.toISOString(),
    itemValues,
    disruptedFlag: disrupted,
    partialFlag: isPartial,
    completed: !isPartial
  };
}

/* ────────────────────────────────────────────────────────
 * Main seed function
 * ──────────────────────────────────────────────────────── */

/**
 * Seeds the database with `count` demo participants.
 *
 * @param {number} count              - Number of participants to generate.
 * @param {Date}   currentSimulatedNow - The current simulated time.
 * @returns {Promise<string[]>} Array of generated participant codes.
 */
export async function seedDemoParticipants(count, currentSimulatedNow) {
  const now = new Date(currentSimulatedNow);
  const generatedCodes = [];

  for (let p = 0; p < count; p++) {
    // ── Demographics ──
    const participantCode = await generateParticipantCode();
    const yearMbbs = randInt(1, 4);
    const age = randInt(18, 25);
    const gender = pick(GENDERS);

    // ── MEQ & Chronotype ──
    const meqTotal = randInt(15, 60);
    const { group, label } = assignChronotypeGroup(meqTotal);

    // ── Enrollment date: stagger 1-16 days before "now" ──
    const daysAgo = randInt(3, 16);
    const enrollmentDate = subDays(startOfDay(now), daysAgo);

    // ── Wake / sleep times ──
    const typicalWakeTime = randomTimeStr(5, 10);
    const typicalSleepTime = randomTimeStr(21, 23);
    const wakeTimeConflict = checkWakeTimeConflict(meqTotal, group, typicalWakeTime);

    // ── Create participant ──
    await createParticipant({
      participantCode,
      uuidToken: uuidv4(),
      yearMbbs,
      age,
      gender,
      groupAssignment: group,
      enrollmentDate: enrollmentDate.toISOString(),
      consentTimestamp: enrollmentDate.toISOString(),
      baselineComplete: true,
      studyComplete: daysAgo >= 15, // Complete if enrolled > 15 days ago
      withdrawn: false
    });

    // ── Baseline scores ──
    const ius12Total = randInt(12, 60);
    const rrs10Total = randInt(10, 40);
    const ips3Total = randInt(3, 15);

    await saveBaselineScores({
      participantCode,
      MEQ_total: meqTotal,
      chronotypeGroup: group,
      IUS12_total: ius12Total,
      RRS10_total: rrs10Total,
      IPS3_total: ips3Total,
      typicalWakeTime,
      typicalSleepTime,
      wakeTimeConflict
    });

    // If completed study, seed exit responses too
    if (daysAgo >= 15) {
      await db.exitResponses.put({
        participantCode,
        PPS12_total: randInt(12, 60),
        PPS12_items: Array.from({ length: 12 }, () => randInt(1, 5)),
        optionalText1: 'The study was very insightful.',
        optionalText2: 'I noticed I delay tasks when I wake up late.',
        optionalText3: '',
        submissionTimestamp: addDays(enrollmentDate, 15).toISOString()
      });
    }

    // ── EMA responses & compliance for each elapsed study day ──
    const currentStudyDay = getStudyDay(enrollmentDate, now);

    for (let day = 1; day <= Math.min(currentStudyDay, 14); day++) {
      const dayRefDate = addDays(startOfDay(enrollmentDate), day);

      for (const st of SURVEY_TYPES) {
        const ema = generateEmaResponse(participantCode, day, st, group, dayRefDate);

        if (ema) {
          // Save EMA response
          await db.emaResponses.put(ema);

          // Save compliance log entry
          await db.complianceLog.put({
            participantCode,
            studyDay: day,
            surveyType: st,
            status: ema.completed ? (ema.disruptedFlag ? 'disrupted' : 'submitted') : 'partial'
          });
        } else {
          // It was missed
          await db.complianceLog.put({
            participantCode,
            studyDay: day,
            surveyType: st,
            status: 'missed'
          });
        }
      }
    }

    generatedCodes.push(participantCode);
  }

  return generatedCodes;
}
