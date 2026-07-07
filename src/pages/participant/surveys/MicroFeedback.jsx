import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSimulatedNow } from '../../../contexts/SimulatedClockContext';
import { getRecentEmaResponses, getEmaResponse } from '../../../data/emaRepo';
import { getCompliancePercentage, getComplianceForParticipant } from '../../../data/complianceRepo';
import { getActiveParticipant } from '../../../data/participantRepo';
import { getStudyDay, getNextWindow, formatWindowTime } from '../../../utils/windowLogic';

/**
 * Micro-Feedback — shown after the evening survey.
 * Generates brief, non-judgmental insights from the participant's own data only.
 */
export default function MicroFeedback({ participantCode: propCode, studyDay: propDay, onDone }) {
  const navigate = useNavigate();
  const simulatedNow = useSimulatedNow();
  const [insights, setInsights] = useState([]);
  const [streak, setStreak] = useState(0);
  const [nextWindow, setNextWindow] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function compute() {
      const participant = await getActiveParticipant();
      if (!participant) return;

      const code = propCode || participant.participantCode;
      const day = propDay || getStudyDay(participant.enrollmentDate, simulatedNow);
      const results = [];

      // 1. Rumination trend — last 3 days of evening responses vs today
      const todayEvening = await getEmaResponse(code, day, 'E');
      const todayRum = todayEvening?.itemValues?.evening_rum_daily;

      if (todayRum != null && day > 1) {
        const recentResponses = await getRecentEmaResponses(code, 4, day); // includes today
        const pastEvenings = recentResponses.filter(
          (r) => r.surveyType === 'E' && r.completed && r.studyDay < day && r.studyDay >= day - 3
        );
        if (pastEvenings.length === 3) {
          const avgRum =
            pastEvenings.reduce((sum, r) => sum + (r.itemValues?.evening_rum_daily || 0), 0) /
            pastEvenings.length;

          if (todayRum > avgRum + 0.5) {
            results.push({
              icon: '📈',
              text: 'Your rumination today was higher than your recent 3-day average.',
              tone: 'neutral',
            });
          } else if (todayRum < avgRum - 0.5) {
            results.push({
              icon: '📉',
              text: 'Your rumination today was lower than your recent 3-day average.',
              tone: 'positive',
            });
          } else {
            results.push({
              icon: '➡️',
              text: 'Your rumination today was about the same as your recent average.',
              tone: 'neutral',
            });
          }
        }
      }

      // 2. Sleep + morning rumination insight
      if (day > 1) {
        const todayMorning = await getEmaResponse(code, day, 'M');
        const yesterdayEvening = await getEmaResponse(code, day - 1, 'E');

        if (
          todayMorning?.itemValues?.morning_waketime &&
          yesterdayEvening?.itemValues?.evening_sleeptime
        ) {
          const wake = todayMorning.itemValues.morning_waketime; // "HH:mm"
          const sleep = yesterdayEvening.itemValues.evening_sleeptime; // "HH:mm"
          const [wH, wM] = wake.split(':').map(Number);
          const [sH, sM] = sleep.split(':').map(Number);
          // Rough hours slept (assumes same/next calendar day)
          let hoursSlept = wH + wM / 60 - (sH + sM / 60);
          if (hoursSlept < 0) hoursSlept += 24;

          const morningRum = todayMorning.itemValues?.morning_rum;
          if (hoursSlept < 6 && morningRum >= 5) {
            results.push({
              icon: '🌙',
              text: 'Short sleep nights tend to coincide with more morning rumination for you.',
              tone: 'info',
            });
          }
        }
      }

      // 3. Procrastination note
      if (todayEvening?.itemValues?.evening_proc_daily >= 5) {
        results.push({
          icon: '📝',
          text: 'High delay day noted. No judgement — just data.',
          tone: 'neutral',
        });
      }

      // 4. Compliance streak
      const allCompliance = await getComplianceForParticipant(code);
      let streakCount = 0;
      for (let d = day; d >= 1; d--) {
        const dayEntries = allCompliance.filter(
          (e) => e.studyDay === d && e.status === 'submitted'
        );
        const surveyTypes = new Set(dayEntries.map((e) => e.surveyType));
        if (surveyTypes.has('M') && surveyTypes.has('A') && surveyTypes.has('E')) {
          streakCount++;
        } else {
          break;
        }
      }
      if (!cancelled) setStreak(streakCount);

      if (streakCount >= 2) {
        results.push({
          icon: '🔥',
          text: `${streakCount}-day streak! All surveys completed for ${streakCount} consecutive days.`,
          tone: 'positive',
        });
      }

      // 5. Next window time
      if (participant.groupAssignment) {
        const next = getNextWindow(participant.groupAssignment, simulatedNow);
        if (!cancelled) setNextWindow(next);
      }

      // If no insights generated, add a gentle default
      if (results.length === 0) {
        results.push({
          icon: '✨',
          text: 'Thanks for completing today\'s surveys. Your data has been recorded.',
          tone: 'positive',
        });
      }

      if (!cancelled) {
        setInsights(results);
        setLoading(false);
      }
    }
    compute();
    return () => { cancelled = true; };
  }, [propCode, propDay, simulatedNow]);

  const handleContinue = () => {
    if (onDone) {
      onDone();
    } else {
      navigate('/');
    }
  };

  if (loading) {
    return (
      <div className="screen-container animate-fade-in">
        <div className="flex-1 flex items-center justify-center">
          <p className="text-text-secondary animate-pulse-slow">Generating insights…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="screen-container animate-fade-in">
      {/* Header */}
      <div className="text-center pt-4 pb-6">
        <div className="text-4xl mb-3">🪞</div>
        <h1 className="text-xl font-bold text-text-primary">Your Daily Snapshot</h1>
        <p className="text-sm text-text-secondary mt-1">
          Brief reflections from your own data
        </p>
      </div>

      {/* Insight cards */}
      <div className="flex-1 flex flex-col gap-3">
        {insights.map((insight, idx) => (
          <div
            key={idx}
            className="card animate-slide-up border-l-4"
            style={{
              animationDelay: `${idx * 100}ms`,
              borderLeftColor:
                insight.tone === 'positive'
                  ? 'var(--color-success)'
                  : insight.tone === 'info'
                    ? 'var(--color-primary)'
                    : 'var(--color-border)',
            }}
          >
            <div className="flex items-start gap-3">
              <span className="text-2xl flex-shrink-0 mt-0.5">{insight.icon}</span>
              <p className="text-sm text-text-primary leading-relaxed">{insight.text}</p>
            </div>
          </div>
        ))}

        {/* Streak badge */}
        {streak > 0 && (
          <div className="card bg-accent-morning/10 border-accent-morning/30 text-center animate-slide-up mt-2">
            <p className="text-sm font-semibold text-text-primary">
              🔥 {streak}-day completion streak
            </p>
          </div>
        )}

        {/* Next window */}
        {nextWindow && (
          <div className="card bg-primary-light/50 border-primary/10 text-center mt-2 animate-slide-up">
            <p className="text-xs text-text-secondary">
              Next survey ({nextWindow.surveyType === 'M' ? 'Morning' : nextWindow.surveyType === 'A' ? 'Afternoon' : 'Evening'}) opens at{' '}
              <span className="font-semibold text-primary">
                {formatWindowTime(nextWindow.openTime)}
              </span>
            </p>
          </div>
        )}
      </div>

      {/* Continue */}
      <div className="pt-6 pb-2">
        <button onClick={handleContinue} className="btn btn-primary w-full" type="button">
          Continue
        </button>
      </div>
    </div>
  );
}
