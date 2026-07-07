import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSimulatedClock } from '../../../contexts/SimulatedClockContext';
import { getActiveParticipant, updateParticipant } from '../../../data/participantRepo';
import { saveBaselineScores } from '../../../data/baselineRepo';
import { WINDOWS } from '../../../utils/windowLogic';

/* ─── Group Metadata ─── */
const GROUP_META = {
  A: {
    emoji: '☀️',
    label: 'Early Bird',
    color: 'var(--color-accent-morning)',
    bgColor: 'rgba(242, 197, 114, 0.12)',
    explanation:
      'Your surveys will arrive in the morning (7 AM), afternoon (1 PM), and evening (7 PM). Your natural schedule is early — we\'ve matched your surveys to it.',
  },
  B: {
    emoji: '⚖️',
    label: 'Middle Ground',
    color: 'var(--color-primary)',
    bgColor: 'var(--color-primary-light)',
    explanation:
      'Your surveys will arrive mid-morning (9 AM), mid-afternoon (2 PM), and evening (8 PM). You\'re a flexible sleeper — your schedule reflects that.',
  },
  C: {
    emoji: '🌙',
    label: 'Night Owl',
    color: 'var(--color-secondary)',
    bgColor: 'rgba(142, 125, 190, 0.12)',
    explanation:
      'Your surveys will arrive late morning (11 AM), late afternoon (4 PM), and late evening (10 PM–1 AM). Your natural rhythm is later — we\'ve matched it so no survey asks you to respond while you\'re asleep.',
  },
};

/**
 * Format hour number to readable time string.
 * Handles wrap-around for hours > 23 (e.g. 25 → 1:00 AM).
 */
function formatHour(h) {
  const normalized = h % 24;
  const period = normalized >= 12 ? 'PM' : 'AM';
  const display = normalized === 0 ? 12 : normalized > 12 ? normalized - 12 : normalized;
  return `${display}:00 ${period}`;
}

/**
 * Detect user platform from navigator.userAgent.
 * @returns {'ios'|'android'|'other'}
 */
function detectPlatform() {
  const ua = navigator.userAgent || '';
  if (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
    return 'ios';
  }
  if (/Android/i.test(ua)) {
    return 'android';
  }
  return 'other';
}

export default function BaselineCompletePage() {
  const navigate = useNavigate();
  const { simulatedNow } = useSimulatedClock();
  const [saved, setSaved] = useState(false);
  const [participantCode, setParticipantCode] = useState('');
  const [group, setGroup] = useState('B');
  const [error, setError] = useState(null);

  const platform = detectPlatform();
  const meta = GROUP_META[group];
  const windows = WINDOWS[group];

  useEffect(() => {
    async function saveData() {
      try {
        // 1. Read from localStorage
        const meqTotal = parseInt(localStorage.getItem('mindtrace_meq_total') || '0', 10);
        const meqGroup = localStorage.getItem('mindtrace_meq_group') || 'B';
        const ius12Total = parseInt(localStorage.getItem('mindtrace_ius12_total') || '0', 10);
        const rrs10Total = parseInt(localStorage.getItem('mindtrace_rrs10_total') || '0', 10);
        const ips3Total = parseInt(localStorage.getItem('mindtrace_ips3_total') || '0', 10);
        const wakeTime = localStorage.getItem('mindtrace_wakeTime') || '';
        const sleepTime = localStorage.getItem('mindtrace_sleepTime') || '';
        const wakeTimeConflict = localStorage.getItem('mindtrace_wakeTimeConflict') === 'true';

        setGroup(meqGroup);

        // 2. Get active participant
        const participant = await getActiveParticipant();
        if (!participant) {
          setError('No active participant found. Please start from the beginning.');
          return;
        }
        setParticipantCode(participant.participantCode);

        // 3. Save baseline scores to DB
        await saveBaselineScores({
          participantCode: participant.participantCode,
          MEQ_total: meqTotal,
          chronotypeGroup: meqGroup,
          IUS12_total: ius12Total,
          RRS10_total: rrs10Total,
          IPS3_total: ips3Total,
          typicalWakeTime: wakeTime,
          typicalSleepTime: sleepTime,
          wakeTimeConflict,
        });

        // 4. Update participant record
        await updateParticipant(participant.participantCode, {
          baselineComplete: true,
          groupAssignment: meqGroup,
          conflictFlag: wakeTimeConflict,
        });

        // 5. Clear baseline localStorage items
        [
          'mindtrace_meq_total',
          'mindtrace_meq_group',
          'mindtrace_ius12_total',
          'mindtrace_rrs10_total',
          'mindtrace_ips3_total',
          'mindtrace_wakeTimeConflict',
        ].forEach((key) => localStorage.removeItem(key));

        setSaved(true);
      } catch (err) {
        console.error('Failed to save baseline data:', err);
        setError('Something went wrong saving your data. Please try again.');
      }
    }

    saveData();
  }, []);

  /* ── Error State ── */
  if (error) {
    return (
      <div className="screen-container animate-fade-in">
        <div className="flex-1 flex flex-col items-center justify-center text-center px-4">
          <span className="text-4xl mb-4">😟</span>
          <h2 className="text-xl font-bold text-text-primary mb-2">Oops</h2>
          <p className="text-text-secondary mb-6">{error}</p>
          <button className="btn btn-primary" onClick={() => navigate('/')}>
            Go Home
          </button>
        </div>
      </div>
    );
  }

  /* ── Loading State ── */
  if (!saved) {
    return (
      <div className="screen-container">
        <div className="flex-1 flex flex-col items-center justify-center">
          <div className="animate-pulse-slow text-4xl mb-4">💾</div>
          <p className="text-text-secondary font-medium">Saving your responses…</p>
        </div>
      </div>
    );
  }

  /* ── Window Schedule Labels ── */
  const windowLabels = ['M', 'A', 'E'];
  const windowNames = { M: 'Morning', A: 'Afternoon', E: 'Evening' };
  const windowEmoji = { M: '🌅', A: '☀️', E: '🌙' };

  /* ── Success / Completion Screen ── */
  return (
    <div className="screen-container animate-fade-in">
      <div className="flex-1 flex flex-col py-4 gap-5">
        {/* Celebration Header */}
        <div className="text-center animate-slide-up">
          <div className="text-5xl mb-3">🎉</div>
          <h1 className="text-2xl font-bold text-text-primary mb-1">
            Baseline Complete!
          </h1>
          <p className="text-text-secondary text-sm">
            You're all set to begin the study.
          </p>
        </div>

        {/* Participant Code Card */}
        <div
          className="card card-elevated text-center animate-slide-up"
          style={{ animationDelay: '0.1s', animationFillMode: 'backwards' }}
        >
          <p className="text-xs font-medium text-text-secondary uppercase tracking-wide mb-1">
            Your Participant Code
          </p>
          <p
            className="text-2xl font-bold tracking-widest"
            style={{ color: 'var(--color-primary)' }}
          >
            {participantCode}
          </p>
        </div>

        {/* Chronotype Group Card */}
        <div
          className="card card-elevated animate-slide-up"
          style={{
            animationDelay: '0.15s',
            animationFillMode: 'backwards',
            borderLeft: `4px solid ${meta.color}`,
            backgroundColor: meta.bgColor,
          }}
        >
          <div className="flex items-center gap-3 mb-2">
            <span className="text-3xl">{meta.emoji}</span>
            <div>
              <p className="text-xs text-text-secondary font-medium uppercase tracking-wide">
                Your Chronotype
              </p>
              <p className="text-lg font-bold text-text-primary">
                Group {group} — {meta.label}
              </p>
            </div>
          </div>
          <p className="text-sm text-text-secondary leading-relaxed">
            {meta.explanation}
          </p>
        </div>

        {/* Window Schedule Card */}
        <div
          className="card animate-slide-up"
          style={{ animationDelay: '0.2s', animationFillMode: 'backwards' }}
        >
          <p className="text-xs font-medium text-text-secondary uppercase tracking-wide mb-3">
            📅 Your Daily Survey Schedule
          </p>
          <div className="flex flex-col gap-2">
            {windowLabels.map((wKey) => {
              const [open, close] = windows[wKey];
              return (
                <div
                  key={wKey}
                  className="flex items-center justify-between py-2 px-3 rounded-xl"
                  style={{ backgroundColor: 'var(--color-primary-light)' }}
                >
                  <span className="flex items-center gap-2 text-sm font-medium text-text-primary">
                    <span>{windowEmoji[wKey]}</span>
                    {windowNames[wKey]}
                  </span>
                  <span className="text-sm font-semibold" style={{ color: 'var(--color-primary)' }}>
                    {formatHour(open)} – {formatHour(close)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Add to Home Screen Card */}
        <div
          className="card animate-slide-up"
          style={{ animationDelay: '0.25s', animationFillMode: 'backwards' }}
        >
          <p className="text-xs font-medium text-text-secondary uppercase tracking-wide mb-2">
            📱 Add to Home Screen
          </p>
          {platform === 'ios' && (
            <p className="text-sm text-text-secondary leading-relaxed">
              Tap the <strong>Share icon ⎋</strong> at the bottom of Safari, then tap{' '}
              <strong>"Add to Home Screen"</strong>.
            </p>
          )}
          {platform === 'android' && (
            <p className="text-sm text-text-secondary leading-relaxed">
              Look for the install banner, or tap <strong>⋮</strong> (three dots) →{' '}
              <strong>"Add to Home Screen"</strong>.
            </p>
          )}
          {platform === 'other' && (
            <div className="text-sm text-text-secondary leading-relaxed">
              <p className="mb-1">
                <strong>iOS:</strong> Tap the Share icon ⎋ then "Add to Home Screen"
              </p>
              <p>
                <strong>Android:</strong> Look for the install banner or tap ⋮ → "Add to Home Screen"
              </p>
            </div>
          )}
        </div>

        {/* What to Expect Card */}
        <div
          className="card animate-slide-up"
          style={{ animationDelay: '0.3s', animationFillMode: 'backwards' }}
        >
          <p className="text-xs font-medium text-text-secondary uppercase tracking-wide mb-3">
            🔮 What to Expect Next
          </p>
          <ul className="flex flex-col gap-2">
            {[
              'Starting tomorrow, you\'ll receive 3 brief surveys daily for 14 days.',
              'Each takes less than 2 minutes.',
              'Surveys are time-locked to your schedule.',
              'After 14 days, you\'ll complete a brief exit survey and see your personalized report.',
            ].map((text, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 text-sm text-text-secondary leading-relaxed"
              >
                <span
                  className="flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold text-white mt-0.5"
                  style={{ backgroundColor: 'var(--color-success)' }}
                >
                  {idx + 1}
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* CTA Button */}
      <div className="pt-4 pb-2">
        <button
          className="btn btn-primary w-full text-lg"
          style={{
            background: `linear-gradient(135deg, var(--color-success), var(--color-primary))`,
            boxShadow: '0 4px 16px rgba(92, 138, 92, 0.3)',
          }}
          onClick={() => navigate('/')}
        >
          🚀 Continue to Study
        </button>
      </div>
    </div>
  );
}
