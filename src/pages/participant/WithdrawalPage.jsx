import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getActiveParticipant } from '../../data/participantRepo';
import { logWithdrawal } from '../../data/withdrawalRepo';

export default function WithdrawalPage() {
  const navigate = useNavigate();
  const [participant, setParticipant] = useState(null);
  const [confirmCode, setConfirmCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function load() {
      const active = await getActiveParticipant();
      if (active) {
        setParticipant(active);
      } else {
        navigate('/welcome');
      }
    }
    load();
  }, [navigate]);

  const handleWithdrawal = async (e) => {
    e.preventDefault();
    if (!participant) return;

    if (confirmCode !== participant.participantCode) {
      setError('The code you entered does not match your participant code.');
      return;
    }

    setLoading(true);
    try {
      // Deletes all records from Dexie tables and logs the withdrawal log entry
      await logWithdrawal(participant.participantCode);
      
      // Clean up localStorage keys
      localStorage.removeItem('mindtrace_activeCode');
      localStorage.removeItem('mindtrace_wakeTime');
      localStorage.removeItem('mindtrace_sleepTime');
      localStorage.removeItem('mindtrace_withdrawal_deadline');
      
      alert('Withdrawal successful. All local data associated with your profile has been deleted.');
      navigate('/welcome');
    } catch (err) {
      console.error(err);
      setError('An error occurred during withdrawal. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!participant) {
    return (
      <div className="screen-container justify-center items-center">
        <p className="text-text-secondary">Loading...</p>
      </div>
    );
  }

  return (
    <div className="screen-container justify-center animate-fade-in">
      <div className="card border-danger/30 bg-danger/5 mb-6">
        <h1 className="text-xl font-bold text-danger mb-3 flex items-center gap-2">
          ⚠️ Critical: Withdraw from Study
        </h1>
        <p className="text-text-primary text-sm leading-relaxed mb-3">
          Withdrawing from this study will <strong>permanently delete all your local data</strong>, including Demographics, MEQ-13, Baseline Scores, daily EMA responses, and compliance trackers.
        </p>
        <p className="text-text-secondary text-xs">
          This action cannot be undone. Only a record of your withdrawal with your participant code and timestamp will be retained (pseudonymised log).
        </p>
      </div>

      <form onSubmit={handleWithdrawal} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-2">
            Confirm your participant code:
          </label>
          <div className="p-3 bg-primary-light rounded-xl font-mono text-center font-bold text-lg text-primary mb-3">
            {participant.participantCode}
          </div>
          <input
            type="text"
            value={confirmCode}
            onChange={(e) => {
              setConfirmCode(e.target.value.toUpperCase());
              setError('');
            }}
            placeholder="Type your code here"
            className="input text-center font-mono font-bold"
            disabled={loading}
            required
          />
          {error && <p className="text-danger text-xs mt-2">{error}</p>}
        </div>

        <button
          type="submit"
          disabled={confirmCode !== participant.participantCode || loading}
          className="btn btn-danger w-full mt-2"
        >
          {loading ? 'Processing Withdrawal...' : 'Yes, Delete All My Data'}
        </button>

        <button
          type="button"
          onClick={() => navigate('/settings')}
          className="btn btn-outline w-full"
          disabled={loading}
        >
          Cancel and Return
        </button>
      </form>
    </div>
  );
}
