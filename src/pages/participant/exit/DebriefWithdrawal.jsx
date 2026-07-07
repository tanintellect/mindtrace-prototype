import React from 'react';

export default function DebriefWithdrawal({ onComplete }) {
  return (
    <div className="screen-container justify-center animate-fade-in">
      <div className="card border-warning/30 bg-warning/5 p-6 mb-6 text-center">
        <div className="text-4xl mb-3">🔒</div>
        <h1 className="text-xl font-bold text-text-primary mb-3">
          Your Right to Withdraw
        </h1>
        <p className="text-text-primary text-sm leading-relaxed mb-4">
          Now that you know the full aims of the study, you have the opportunity to withdraw your data.
        </p>
        <p className="text-text-secondary text-xs leading-relaxed mb-4">
          If you choose to keep your data, a 48-hour withdrawal window will begin. During this period, you can still delete your data from the settings menu. After 48 hours, your data will remain in the study analysis.
        </p>
      </div>

      <div className="space-y-3">
        <button
          onClick={() => onComplete('keep')}
          className="btn btn-primary w-full py-3 font-semibold"
        >
          ✓ Keep My Data in the Study
        </button>

        <button
          onClick={() => onComplete('withdraw')}
          className="btn btn-danger w-full py-3 font-semibold text-white"
        >
          ✕ Request Data Deletion (Withdraw)
        </button>
      </div>
    </div>
  );
}
