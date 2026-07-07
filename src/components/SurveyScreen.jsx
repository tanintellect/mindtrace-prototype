import React from 'react';
import { Link } from 'react-router-dom';


/**
 * Single-question survey screen wrapper.
 * One question per screen with consistent layout, progress bar, and navigation.
 */
export default function SurveyScreen({
  children,
  questionNumber,
  totalQuestions,
  questionText,
  onNext,
  onBack,
  canGoNext = true,
  isLast = false,
  variant = 'primary',
  subtitle = '',
}) {
  const accentBg =
    variant === 'morning'
      ? 'bg-accent-morning/10'
      : variant === 'afternoon'
        ? 'bg-accent-afternoon/10'
        : variant === 'evening'
          ? 'bg-secondary/10'
          : 'bg-primary-light';

  const accentBorder =
    variant === 'morning'
      ? 'border-accent-morning/30'
      : variant === 'afternoon'
        ? 'border-accent-afternoon/30'
        : variant === 'evening'
          ? 'border-secondary/30'
          : 'border-primary/20';

  const hasActiveCode = typeof window !== 'undefined' && localStorage.getItem('mindtrace_activeCode');

  return (
    <div className="screen-container animate-fade-in relative">
      {/* Settings gear */}
      {hasActiveCode && (
        <div className="absolute top-4 right-4 z-50">
          <Link to="/settings" className="p-2 rounded-full hover:bg-primary-light text-primary transition-all duration-200 block">
            ⚙️
          </Link>
        </div>
      )}
      {/* Progress */}
      {totalQuestions > 0 && (
        <div className="mb-2">
          <div className="progress-bar-track">

            <div
              className={`progress-bar-fill ${
                variant === 'morning'
                  ? 'bg-accent-morning'
                  : variant === 'afternoon'
                    ? 'bg-accent-afternoon'
                    : variant === 'evening'
                      ? 'bg-secondary'
                      : 'bg-primary'
              }`}
              style={{
                width: `${Math.round((questionNumber / totalQuestions) * 100)}%`,
              }}
            />
          </div>
          <div className="flex justify-between mt-1.5 text-xs text-text-secondary">
            <span>
              {questionNumber} of {totalQuestions}
            </span>
            <span>{Math.round((questionNumber / totalQuestions) * 100)}%</span>
          </div>
        </div>
      )}

      {/* Subtitle */}
      {subtitle && (
        <p className="text-xs font-medium text-text-secondary uppercase tracking-wide mt-3 mb-1">
          {subtitle}
        </p>
      )}

      {/* Question */}
      <div className="flex-1 flex flex-col justify-center py-4">
        <div className={`card ${accentBg} ${accentBorder} border mb-6`}>
          <h2 className="text-lg font-semibold text-text-primary leading-relaxed">
            {questionText}
          </h2>
        </div>

        {/* Answer area */}
        <div className="flex-1">{children}</div>
      </div>

      {/* Navigation */}
      <div className="flex gap-3 pt-4 pb-2">
        {onBack && (
          <button
            onClick={onBack}
            className="btn btn-outline flex-1"
            type="button"
          >
            Back
          </button>
        )}
        <button
          onClick={onNext}
          disabled={!canGoNext}
          className="btn btn-primary flex-1"
          type="button"
        >
          {isLast ? 'Submit' : 'Next'}
        </button>
      </div>
    </div>
  );
}
