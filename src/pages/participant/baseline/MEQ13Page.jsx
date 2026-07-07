import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ProgressBar from '../../../components/ProgressBar';
import SurveyScreen from '../../../components/SurveyScreen';

/* ─── MEQ-19 Items (Horne & Östberg, 1976) ─── */
const MEQ_ITEMS = [
  {
    question: 'Considering only your own "feeling best" rhythm, at what time would you get up if you were entirely free to plan your day?',
    options: ['5:00–6:29 AM', '6:30–7:44 AM', '7:45–9:44 AM', '9:45–10:59 AM', '11:00 AM–12:00 PM'],
  },
  {
    question: 'Considering only your own "feeling best" rhythm, at what time would you go to bed if you were entirely free to plan your evening?',
    options: ['8:00–9:00 PM', '9:01–10:15 PM', '10:16 PM–12:30 AM', '12:31–1:45 AM', '1:46–3:00 AM'],
  },
  {
    question: 'If there is a specific time at which you have to get up in the morning, to what extent are you dependent on being woken up by an alarm clock?',
    options: ['Not at all dependent', 'Slightly dependent', 'Fairly dependent', 'Very dependent'],
  },
  {
    question: 'Assuming adequate environmental conditions, how easy do you find getting up in the mornings?',
    options: ['Not at all easy', 'Not very easy', 'Fairly easy', 'Very easy'],
  },
  {
    question: 'How alert do you feel during the first half hour after having woken in the mornings?',
    options: ['Not at all alert', 'Slightly alert', 'Fairly alert', 'Very alert'],
  },
  {
    question: 'How is your appetite during the first half-hour after having woken in the mornings?',
    options: ['Very poor', 'Fairly poor', 'Fairly good', 'Very good'],
  },
  {
    question: 'During the first half-hour after having woken in the morning, how tired do you feel?',
    options: ['Very tired', 'Fairly tired', 'Fairly refreshed', 'Very refreshed'],
  },
  {
    question: 'When you have no commitments the next day, at what time do you go to bed compared to your usual bedtime?',
    options: ['Seldom or never later', 'Less than one hour later', '1–2 hours later', 'More than two hours later'],
  },
  {
    question: 'You have decided to engage in some physical exercise. A friend suggests you do this one hour twice a week and the best time for him is between 7:00–8:00 a.m. Bearing in mind nothing else but your own "feeling best" rhythm, how do you think you would perform?',
    options: ['Would be on good form', 'Would be on reasonable form', 'Would find it difficult', 'Would find it very difficult'],
  },
  {
    question: 'At what time in the evening do you feel tired and, as a result, in need of sleep?',
    options: ['8:00–9:00 PM', '9:01–10:15 PM', '10:16 PM–12:45 AM', '12:46–2:00 AM', '2:01–3:00 AM'],
  },
  {
    question: 'You wish to be at your peak performance for a test which you know is going to be mentally exhausting and lasting two hours. You are entirely free to plan your day and considering only your own "feeling best" rhythm, which ONE of the four testing times would you choose?',
    options: ['8:00–10:00 AM', '11:00 AM–1:00 PM', '3:00–5:00 PM', '7:00–9:00 PM'],
  },
  {
    question: 'If you went to bed at 11:00 PM, at what level of tiredness would you be?',
    options: ['Not at all tired', 'A little tired', 'Fairly tired', 'Very tired'],
  },
  {
    question: 'For some reason you have gone to bed several hours later than usual, but there is no need to get up at any particular time the next morning. Which ONE of the following events are you most likely to experience?',
    options: [
      'Will wake up at usual time and will NOT fall asleep again',
      'Will wake up at usual time and will doze thereafter',
      'Will wake up at usual time but will fall asleep again',
      'Will NOT wake up until later than usual',
    ],
  },
  {
    question: 'One night you have to remain awake between 4–6 a.m. in order to carry out a night watch. You have no commitments the next day. Which ONE of the following alternatives will suit you best?',
    options: [
      'Would NOT go to bed until watch was over',
      'Would take a nap before and sleep after',
      'Would take a good sleep before and nap after',
      'Would take ALL sleep before watch',
    ],
  },
  {
    question: 'You have to do two hours of hard physical work. You are entirely free to plan your day and considering only your own "feeling best" rhythm, which ONE of the following times would you choose?',
    options: ['8:00–10:00 AM', '11:00 AM–1:00 PM', '3:00–5:00 PM', '7:00–9:00 PM'],
  },
  {
    question: 'You have decided to engage in hard physical exercise. A friend suggests you do this for one hour twice a week and the best time for him is between 10–11 p.m. Bearing in mind nothing else but your own "feeling best" rhythm, how well do you think you would perform?',
    options: ['Would be on good form', 'Would be on reasonable form', 'Would find it difficult', 'Would find it very difficult'],
  },
  {
    question: 'Suppose you can choose your own work hours. Assume you worked a FIVE hour day (including breaks) and your job was interesting and paid by results. Which FIVE CONSECUTIVE HOURS would you select?',
    options: ['Midnight–4:00 AM', '4:00–8:00 AM', '8:00 AM–10:00 AM', '10:00 AM–5:00 PM', '5:00–10:00 PM', '10:00 PM–Midnight'],
  },
  {
    question: 'At what time of day do you think you reach your "feeling best" peak?',
    options: ['Midnight–4:00 AM', '4:00–8:00 AM', '8:00–9:00 AM', '9:00 AM–4:00 PM', '4:00–10:00 PM', '10:00 PM–Midnight'],
  },
  {
    question: 'One hears about "morning" and "evening" types of people. Which ONE of these types do you consider yourself to be?',
    options: [
      'Definitely a "morning" type',
      'Rather more a "morning" than an "evening" type',
      'Rather more an "evening" than a "morning" type',
      'Definitely an "evening" type',
    ],
  },
];

/* ─── Scoring Weights (index-matched to options above) ─── */
const MEQ_WEIGHTS = [
  [5, 4, 3, 2, 1],    // Q1
  [5, 4, 3, 2, 1],    // Q2
  [4, 3, 2, 1],        // Q3
  [1, 2, 3, 4],        // Q4
  [1, 2, 3, 4],        // Q5
  [1, 2, 3, 4],        // Q6
  [1, 2, 3, 4],        // Q7
  [4, 3, 2, 1],        // Q8
  [4, 3, 2, 1],        // Q9
  [5, 4, 3, 2, 1],    // Q10
  [6, 4, 2, 0],        // Q11
  [0, 2, 3, 5],        // Q12
  [4, 3, 2, 1],        // Q13
  [1, 2, 3, 4],        // Q14
  [4, 3, 2, 1],        // Q15
  [1, 2, 3, 4],        // Q16
  [1, 5, 4, 3, 2, 1], // Q17
  [1, 5, 4, 3, 2, 1], // Q18
  [6, 4, 2, 0],        // Q19
];

/**
 * Assign chronotype group based on MEQ-19 total score.
 * @param {number} total - MEQ-19 total score (range 16–86).
 * @returns {'A'|'B'|'C'} Group code.
 */
function assignGroup(total) {
  if (total >= 59) return 'A'; // Early Bird (Moderate + Definite Morning)
  if (total >= 42) return 'B'; // Middle Ground (Intermediate)
  return 'C';                  // Night Owl (Moderate + Definite Evening)
}

/**
 * Cross-check group assignment against self-reported wake time.
 * @param {'A'|'B'|'C'} group
 * @param {string|null} wakeTime - HH:MM format from localStorage.
 * @returns {boolean} True if there is a conflict.
 */
function hasWakeConflict(group, wakeTime) {
  if (!wakeTime) return false;
  const [h, m] = wakeTime.split(':').map(Number);
  // Group A (Early Bird) but wakes at 09:30 or later → conflict
  if (group === 'A' && (h > 9 || (h === 9 && m >= 30))) return true;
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
      subtitle="MEQ-19 · Chronotype"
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
