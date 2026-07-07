import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ProgressBar from '../../../components/ProgressBar';
import SurveyScreen from '../../../components/SurveyScreen';

/* ─── MEQ-13 Items ─── */
const MEQ_ITEMS = [
  {
    question: 'Considering only your own feeling of "best rhythm," at what time would you get up if you were entirely free to plan your day?',
    options: ['5:00-6:30 AM', '6:30-7:45 AM', '7:45-9:45 AM', '9:45-11:00 AM', '11:00 AM-12:00 PM'],
  },
  {
    question: 'Considering only your own feeling of "best rhythm," at what time would you go to bed if you were entirely free to plan your evening?',
    options: ['8:00-9:00 PM', '9:00-10:15 PM', '10:15 PM-12:30 AM', '12:30-1:45 AM'],
  },
  {
    question: 'If you usually have to get up at a specific time in the morning, to what extent are you dependent on being woken up by an alarm clock?',
    options: ['Not at all dependent', 'Slightly dependent', 'Fairly dependent', 'Very dependent', 'Cannot wake without it'],
  },
  {
    question: 'Assuming adequate environmental conditions, how easy do you find getting up in the mornings?',
    options: ['Very difficult', 'Somewhat difficult', 'Fairly easy', 'Very easy'],
  },
  {
    question: 'How alert do you feel during the first half hour after having woken in the morning?',
    options: ['Not at all alert', 'Slightly alert', 'Fairly alert', 'Very alert'],
  },
  {
    question: 'How is your appetite during the first half-hour after having woken in the morning?',
    options: ['Very poor', 'Fairly poor', 'Fairly good', 'Very good'],
  },
  {
    question: 'During the first half-hour after having woken in the morning, how tired do you feel?',
    options: ['Very tired', 'Fairly tired', 'Fairly refreshed', 'Very refreshed'],
  },
  {
    question: 'When you have no commitments the next day, at what time do you go to bed compared to your usual bedtime?',
    options: ['Seldom or never later', 'Less than one hour later', '1-2 hours later', 'More than 2 hours later'],
  },
  {
    question: 'You have decided to engage in some physical exercise. A friend suggests that you do this one hour twice a week and the best time for them is 7:00-8:00 AM. How do you think you would perform?',
    options: ['Would be in good form', 'Would be in reasonable form', 'Would find it difficult', 'Would find it very difficult'],
  },
  {
    question: 'At what time in the evening do you feel tired and in need of sleep?',
    options: ['8:00-9:00 PM', '9:00-10:15 PM', '10:15 PM-12:30 AM', '12:30-1:45 AM', '1:45-3:00 AM'],
  },
  {
    question: 'You wish to be at your peak performance for a test which you know is going to be mentally exhausting (lasting 2 hours). If you were free to plan your day, which ONE of the four testing times would you choose?',
    options: ['8:00-10:00 AM', '11:00 AM-1:00 PM', '3:00-5:00 PM', '7:00-9:00 PM'],
  },
  {
    question: 'If you went to bed at 11:00 PM, at what level of tiredness would you be?',
    options: ['Not at all tired', 'A little tired', 'Fairly tired', 'Very tired'],
  },
  {
    question: 'For some reason you have gone to bed several hours later than usual, but there is no need to get up at any particular time the next morning. Which ONE of the following events are you most likely to experience?',
    options: ['Will wake at usual time and NOT fall asleep again', 'Will wake at usual time and doze thereafter', 'Will wake at usual time but will fall asleep again', 'Will NOT wake until later than usual'],
  },
];

/* ─── Scoring Weights (index-matched to options) ─── */
const MEQ_WEIGHTS = [
  [5, 4, 3, 2, 1],
  [4, 3, 2, 1],
  [5, 4, 3, 2, 1],
  [1, 2, 3, 4],
  [1, 2, 3, 4],
  [1, 2, 3, 4],
  [1, 2, 3, 4],
  [4, 3, 2, 1],
  [4, 3, 2, 1],
  [5, 4, 3, 2, 1],
  [4, 3, 2, 1],
  [1, 2, 3, 4],
  [5, 4, 3, 2, 1],
];

/**
 * Assign chronotype group based on MEQ total score.
 * @param {number} total - MEQ-13 total score (range 13–55).
 * @returns {'A'|'B'|'C'} Group code.
 */
function assignGroup(total) {
  if (total >= 44) return 'A';  // Early Bird
  if (total >= 23) return 'B';  // Middle Ground
  return 'C';                   // Night Owl
}

/**
 * Cross-check group assignment against self-reported wake time.
 * @param {'A'|'B'|'C'} group
 * @param {string|null} wakeTime - HH:MM format from localStorage.
 * @returns {boolean} True if there is a conflict.
 */
function hasWakeConflict(group, wakeTime) {
  if (!wakeTime) return false;
  const [h] = wakeTime.split(':').map(Number);
  // Group A (Early Bird) but wakes at 10:00 or later → conflict
  if (group === 'A' && h >= 10) return true;
  // Group C (Night Owl) but wakes before 07:00 → conflict
  if (group === 'C' && h < 7) return true;
  return false;
}

export default function MEQ13Page() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState(Array(MEQ_ITEMS.length).fill(null));
  const [showConflict, setShowConflict] = useState(false);

  React.useEffect(() => {
    if (showConflict) {
      const timer = setTimeout(() => {
        navigate('/baseline/ius12');
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, [showConflict, navigate]);

  const item = MEQ_ITEMS[step];
  const isLast = step === MEQ_ITEMS.length - 1;

  const handleSelect = (optionIndex) => {
    const updated = [...answers];
    updated[step] = optionIndex;
    setAnswers(updated);
  };

  const handleNext = () => {
    if (isLast) {
      // Compute total score
      const total = answers.reduce(
        (sum, ansIdx, qIdx) => sum + MEQ_WEIGHTS[qIdx][ansIdx],
        0
      );
      const group = assignGroup(total);
      const wakeTime = localStorage.getItem('mindtrace_wakeTime') || null;
      const conflict = hasWakeConflict(group, wakeTime);

      // Store results in localStorage for BaselineCompletePage
      localStorage.setItem('mindtrace_meq_total', String(total));
      localStorage.setItem('mindtrace_meq_group', group);
      if (conflict) {
        localStorage.setItem('mindtrace_wakeTimeConflict', 'true');
      }

      if (conflict) {
        setShowConflict(true);
      } else {
        navigate('/baseline/ius12');
      }
    } else {
      setStep((s) => s + 1);
    }
  };

  const handleBack = () => {
    if (step > 0) setStep((s) => s - 1);
  };

  /* ── Conflict Flag Screen ── */
  if (showConflict) {
    return (
      <div className="screen-container animate-fade-in">
        <div className="flex-1 flex flex-col items-center justify-center text-center px-4">
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center mb-6"
            style={{ backgroundColor: 'var(--color-warning)', opacity: 0.15 }}
          >
            <span className="text-3xl">⚠️</span>
          </div>
          <h2 className="text-xl font-bold text-text-primary mb-3">
            Mixed Pattern Detected
          </h2>
          <p className="text-text-secondary leading-relaxed mb-8">
            Your answers suggest a mixed pattern — this has been flagged for
            review. This won't affect your participation.
          </p>
          <button
            className="btn btn-primary w-full"
            onClick={() => navigate('/baseline/ius12')}
          >
            Continue
          </button>
        </div>
      </div>
    );
  }

  /* ── Main Question Screen ── */
  return (
    <SurveyScreen
      questionNumber={step + 1}
      totalQuestions={MEQ_ITEMS.length}
      questionText={item.question}
      onNext={handleNext}
      onBack={step > 0 ? handleBack : undefined}
      canGoNext={answers[step] != null}
      isLast={isLast}
      subtitle="MEQ-13 · Chronotype"
    >
      {/* Radio-button options */}
      <div className="flex flex-col gap-3">
        {item.options.map((opt, idx) => {
          const isSelected = answers[step] === idx;
          return (
            <label
              key={idx}
              className="card flex items-center gap-3 cursor-pointer transition-all duration-200"
              style={{
                borderColor: isSelected
                  ? 'var(--color-primary)'
                  : 'var(--color-border)',
                backgroundColor: isSelected
                  ? 'var(--color-primary-light)'
                  : 'var(--color-surface)',
                boxShadow: isSelected
                  ? '0 0 0 2px var(--color-primary)'
                  : undefined,
              }}
            >
              <input
                type="radio"
                name={`meq-q${step}`}
                checked={isSelected}
                onChange={() => handleSelect(idx)}
                className="sr-only"
              />
              {/* Custom radio indicator */}
              <span
                className="flex-shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors"
                style={{
                  borderColor: isSelected
                    ? 'var(--color-primary)'
                    : 'var(--color-border)',
                }}
              >
                {isSelected && (
                  <span
                    className="w-2.5 h-2.5 rounded-full animate-scale-in"
                    style={{ backgroundColor: 'var(--color-primary)' }}
                  />
                )}
              </span>
              <span
                className="text-sm font-medium"
                style={{
                  color: isSelected
                    ? 'var(--color-primary)'
                    : 'var(--color-text-primary)',
                }}
              >
                {opt}
              </span>
            </label>
          );
        })}
      </div>
    </SurveyScreen>
  );
}
