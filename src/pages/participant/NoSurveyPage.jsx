import React, { useState, useEffect } from 'react';
import { useSimulatedNow } from '../../contexts/SimulatedClockContext';
import { getActiveParticipant } from '../../data/participantRepo';
import { getEmaResponse } from '../../data/emaRepo';
import { getCompliancePercentage, getComplianceBand } from '../../data/complianceRepo';
import { getStudyDay, formatWindowTime } from '../../utils/windowLogic';
import { useNavigate } from 'react-router-dom';


const STATUS_CONFIG = {
  no_window: {
    icon: '🌿',
    title: 'No survey right now',
    messageTemplate: (time) => `Your next survey window opens at ${time}.`,
    subtitle: "Take it easy — you're all caught up.",
  },
  already_submitted: {
    icon: '✅',
    title: 'Already submitted',
    messageTemplate: (time) => `Great work! Next survey at ${time}.`,
    subtitle: 'Your response has been recorded.',
  },
  window_closed: {
    icon: '⏰',
    title: 'Window closed',
    messageTemplate: (time) => `The next survey opens at ${time}.`,
    subtitle: "This window has ended. Don't worry — it happens.",
  },
};

/**
 * NoSurveyPage — shown when no survey is currently available.
 * Displays status, next window time, today's completion, and compliance %.
 */
export default function NoSurveyPage({ status = 'no_window', nextWindowTime, studyDay: propDay }) {
  const navigate = useNavigate();
  const simulatedNow = useSimulatedNow();
  const [logoTaps, setLogoTaps] = useState(0);

  const handleEmojiClick = () => {
    setLogoTaps((prev) => {
      const next = prev + 1;
      if (next >= 5) {
        localStorage.setItem('mindtrace_devMode', 'true');
        navigate('/dev');
      }
      return next;
    });
  };

  const [todayStatus, setTodayStatus] = useState({ M: null, A: null, E: null });
  const [compliancePct, setCompliancePct] = useState(null);
  const [complianceBand, setComplianceBand] = useState(null);
  const [studyDay, setStudyDay] = useState(propDay || null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const participant = await getActiveParticipant();
      if (!participant || cancelled) return;

      const code = participant.participantCode;
      const day = propDay || getStudyDay(participant.enrollmentDate, simulatedNow);
      if (!cancelled) setStudyDay(day);

      // Today's survey completion status
      const [mResp, aResp, eResp] = await Promise.all([
        getEmaResponse(code, day, 'M'),
        getEmaResponse(code, day, 'A'),
        getEmaResponse(code, day, 'E'),
      ]);

      if (!cancelled) {
        setTodayStatus({
          M: mResp?.completed ? 'done' : mResp ? 'partial' : null,
          A: aResp?.completed ? 'done' : aResp ? 'partial' : null,
          E: eResp?.completed ? 'done' : eResp ? 'partial' : null,
        });
      }

      // Compliance
      const pct = await getCompliancePercentage(code);
      if (!cancelled) {
        setCompliancePct(pct);
        setComplianceBand(getComplianceBand(pct));
      }
    }
    load();
    return () => { cancelled = true; };
  }, [simulatedNow, propDay]);

  const config = STATUS_CONFIG[status] || STATUS_CONFIG.no_window;
  const formattedTime = nextWindowTime ? formatWindowTime(new Date(nextWindowTime)) : '—';

  const SURVEY_LABELS = { M: 'Morning', A: 'Afternoon', E: 'Evening' };

  return (
    <div className="screen-container animate-fade-in">
      {/* Study day header */}
      {studyDay != null && (
        <div className="text-center pt-2 pb-1">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-widest">
            Day {studyDay} of 14
          </p>
          <p className="text-xs text-text-secondary mt-0.5">
            {simulatedNow.toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'short',
              day: 'numeric',
            })}
          </p>
        </div>
      )}

      {/* Main status */}
      <div className="flex-1 flex flex-col items-center justify-center text-center px-4">
        <div 
          className="text-6xl mb-4 animate-scale-in cursor-pointer select-none"
          onClick={handleEmojiClick}
          title="Tap 5 times to enter Dev Mode"
        >
          {config.icon}
        </div>
        <h1 className="text-xl font-bold text-text-primary mb-2">{config.title}</h1>

        <p className="text-text-secondary text-sm mb-1">{config.messageTemplate(formattedTime)}</p>
        <p className="text-text-secondary text-xs opacity-70">{config.subtitle}</p>
      </div>

      {/* Today's completion status */}
      <div className="card mb-3">
        <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-3">
          Today's Surveys
        </h3>
        <div className="flex justify-between gap-2">
          {['M', 'A', 'E'].map((type) => {
            const s = todayStatus[type];
            const isDone = s === 'done';
            const isPartial = s === 'partial';
            return (
              <div
                key={type}
                className={`flex-1 rounded-xl py-3 text-center transition-all ${
                  isDone
                    ? 'bg-success/10 border border-success/20'
                    : isPartial
                      ? 'bg-warning/10 border border-warning/20'
                      : 'bg-bg border border-border'
                }`}
              >
                <span className="text-lg block mb-1">
                  {isDone ? '✓' : isPartial ? '◐' : '○'}
                </span>
                <span
                  className={`text-xs font-medium ${
                    isDone
                      ? 'text-success'
                      : isPartial
                        ? 'text-warning'
                        : 'text-text-secondary'
                  }`}
                >
                  {SURVEY_LABELS[type]}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Compliance card */}
      {compliancePct != null && complianceBand && (
        <div className="card mb-2">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wide">
              Overall Compliance
            </h3>
            <span
              className={`text-sm font-bold ${
                complianceBand.color === 'success'
                  ? 'text-success'
                  : complianceBand.color === 'good-success'
                    ? 'text-success/80'
                    : complianceBand.color === 'warning'
                      ? 'text-warning'
                      : 'text-danger'
              }`}
            >
              {compliancePct}%
            </span>
          </div>
          <div className="progress-bar-track">
            <div
              className={`progress-bar-fill ${
                complianceBand.color === 'success'
                  ? 'bg-success'
                  : complianceBand.color === 'good-success'
                    ? 'bg-success/80'
                    : complianceBand.color === 'warning'
                      ? 'bg-warning'
                      : 'bg-danger'
              }`}
              style={{ width: `${compliancePct}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
