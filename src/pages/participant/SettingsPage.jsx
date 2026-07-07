import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { getActiveParticipant } from '../../data/participantRepo';
import { useSimulatedClock } from '../../contexts/SimulatedClockContext';
import { getStudyDay } from '../../utils/windowLogic';
import { isBefore, parseISO } from 'date-fns';

export default function SettingsPage() {
  const navigate = useNavigate();
  const { simulatedNow } = useSimulatedClock();
  const [participant, setParticipant] = useState(null);
  const [studyDay, setStudyDay] = useState(0);
  const [withdrawalDeadline, setWithdrawalDeadline] = useState(null);
  const [aboutOpen, setAboutOpen] = useState(false);

  useEffect(() => {
    async function load() {
      const active = await getActiveParticipant();
      if (active) {
        setParticipant(active);
        setStudyDay(getStudyDay(active.enrollmentDate, simulatedNow));
      } else {
        navigate('/screening');
      }

      // Check 48h withdrawal deadline
      const deadlineStr = localStorage.getItem('mindtrace_withdrawal_deadline');
      if (deadlineStr) {
        setWithdrawalDeadline(deadlineStr);
      }
    }
    load();
  }, [simulatedNow, navigate]);

  const groupLabels = {
    A: 'Group A (Early Bird)',
    B: 'Group B (Middle Ground)',
    C: 'Group C (Night Owl)',
  };

  const getWithdrawalTimeRemaining = () => {
    if (!withdrawalDeadline) return null;
    const deadline = parseISO(withdrawalDeadline);
    const diffMs = deadline.getTime() - simulatedNow.getTime();
    if (diffMs <= 0) return 'Expired';
    
    const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    return `${diffHrs}h ${diffMins}m remaining`;
  };

  const deadlineRemaining = getWithdrawalTimeRemaining();
  const showDeadlineBanner = deadlineRemaining && deadlineRemaining !== 'Expired';

  return (
    <div className="screen-container animate-fade-in">
      <div className="flex items-center justify-between border-b border-border pb-4 mb-6">
        <h1 className="text-xl font-bold text-text-primary">Settings</h1>
        <Link to="/" className="text-primary font-semibold text-sm hover:underline">
          Back to Portal
        </Link>
      </div>

      {showDeadlineBanner && (
        <div className="bg-warning/10 border border-warning/20 rounded-2xl p-4 mb-6 animate-scale-in">
          <p className="text-warning text-sm font-bold flex items-center gap-2">
            ⚠️ 48-Hour Withdrawal Window
          </p>
          <p className="text-text-secondary text-xs mt-1">
            You can still withdraw and delete all your study data. Time remaining in withdrawal window:
          </p>
          <p className="text-text-primary text-sm font-semibold mt-1">
            {deadlineRemaining}
          </p>
        </div>
      )}

      {/* Participant Info */}
      {participant && (
        <div className="card mb-6">
          <h2 className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-4">
            Participant Profile
          </h2>
          <div className="space-y-4">
            <div className="flex justify-between items-center border-b border-border/50 pb-2">
              <span className="text-sm text-text-secondary">Participant Code</span>
              <span className="text-sm font-mono font-bold text-text-primary bg-primary-light px-2 py-0.5 rounded">
                {participant.participantCode}
              </span>
            </div>
            <div className="flex justify-between items-center border-b border-border/50 pb-2">
              <span className="text-sm text-text-secondary">Assigned Chronotype</span>
              <span className="text-sm font-semibold text-text-primary">
                {groupLabels[participant.groupAssignment] || 'None'}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-text-secondary">Current Study Day</span>
              <span className="text-sm font-semibold text-text-primary">
                Day {studyDay} of 14
              </span>
            </div>
          </div>
        </div>
      )}

      {/* About Box */}
      <div className="card mb-6">
        <button
          onClick={() => setAboutOpen(!aboutOpen)}
          className="w-full flex justify-between items-center text-left"
        >
          <span className="text-sm font-semibold text-text-primary">About MindTrace Study</span>
          <span className="text-text-secondary">{aboutOpen ? '▲' : '▼'}</span>
        </button>
        {aboutOpen && (
          <div className="mt-4 text-xs text-text-secondary space-y-2 border-t border-border pt-3 animate-fade-in">
            <p>
              MindTrace is an Ecological Momentary Assessment (EMA) study designed for MBBS students to track daily academic habits, sleep cycles, procrastination levels, and thinking patterns.
            </p>
            <p>
              <strong>Data Privacy:</strong> This is a local-only prototype. All survey responses, baseline profiles, and compliance logs are stored directly on this device via IndexedDB (Dexie.js). No data is sent to any server.
            </p>
            <p>
              <strong>Credits:</strong> Built for research prototype purposes.
            </p>
          </div>
        )}
      </div>

      {/* Navigation Options */}
      <div className="space-y-3 mb-8">
        <Link to="/dev" className="btn btn-outline w-full flex items-center justify-between">
          <span>🛠 Open Dev / Testing Panel</span>
          <span>→</span>
        </Link>
        <Link to="/researcher" className="btn btn-outline w-full flex items-center justify-between">
          <span>📊 Open Researcher Dashboard</span>
          <span>→</span>
        </Link>
        <Link to="/withdraw" className="btn btn-danger w-full flex items-center justify-between text-white">
          <span>🔴 Withdraw & Delete All Data</span>
          <span>→</span>
        </Link>
      </div>

      <div className="text-center mt-auto py-4">
        <p className="text-xs text-text-secondary">
          MindTrace Prototype v0.1
        </p>
        <p className="text-[10px] text-text-secondary/60 mt-0.5">
          Local Storage / IndexedDB Only
        </p>
      </div>
    </div>
  );
}
