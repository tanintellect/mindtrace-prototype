import React from 'react';

/**
 * Progress bar for multi-step flows.
 * Shows step dots with optional connecting lines and a percentage bar.
 */
export default function ProgressBar({
  current,
  total,
  variant = 'primary', // 'morning' | 'afternoon' | 'evening' | 'primary'
  showLabel = true,
}) {
  const percentage = Math.round((current / total) * 100);

  const accentColor =
    variant === 'morning'
      ? 'bg-accent-morning'
      : variant === 'afternoon'
        ? 'bg-accent-afternoon'
        : variant === 'evening'
          ? 'bg-secondary'
          : 'bg-primary';

  return (
    <div className="w-full mb-6">
      {/* Bar */}
      <div className="progress-bar-track">
        <div
          className={`progress-bar-fill ${accentColor}`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      {/* Label */}
      {showLabel && (
        <div className="flex justify-between items-center mt-2">
          <span className="text-xs text-text-secondary font-medium">
            Question {current} of {total}
          </span>
          <span className="text-xs text-text-secondary">
            {percentage}%
          </span>
        </div>
      )}
    </div>
  );
}
