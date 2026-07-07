import React, { useState, useEffect, useCallback } from 'react';
import SurveyScreen from '../../../components/SurveyScreen';
import LikertSlider from '../../../components/LikertSlider';
import TimePicker from '../../../components/TimePicker';
import { saveEmaResponse, getInProgressSurvey } from '../../../data/emaRepo';
import { logCompliance } from '../../../data/complianceRepo';
import { useSimulatedClock } from '../../../contexts/SimulatedClockContext';

const ITEMS = [
  {
    key: 'evening_rum_daily',
    question: 'Looking back at today, how much did you ruminate or dwell on negative thoughts overall?',
    type: 'slider',
    minLabel: 'Not at all',
    maxLabel: 'Very much',
  },
  {
    key: 'evening_proc_daily',
    question: 'How much did you procrastinate on academic work today overall?',
    type: 'slider',
    minLabel: 'Not at all',
    maxLabel: 'Very much',
  },
  {
    key: 'evening_IU_daily',
    question: 'How uncertain or anxious about the future did you feel today overall?',
    type: 'slider',
    minLabel: 'Not at all',
    maxLabel: 'Very much',
  },
  {
    key: 'evening_timesat',
    question: 'How satisfied are you with how you used your time today?',
    type: 'slider',
    minLabel: 'Very dissatisfied',
    maxLabel: 'Very satisfied',
  },
  {
    key: 'evening_sleeptime',
    question: 'Roughly what time do you plan to go to sleep tonight?',
    type: 'time',
  },
  {
    key: 'evening_freetext',
    question: 'Any brief thoughts about your day? (Optional)',
    type: 'freetext',
    maxLength: 200,
    skippable: true,
  },
  {
    key: 'disrupted_flag',
    question: 'Flag today as disrupted?',
    type: 'disruption',
  },
];

const DISRUPTION_REASONS = ['Exam', 'Travel', 'Illness', 'Festival', 'Other'];

/**
 * Evening EMA Survey — 6 items + optional disruption flag, one per screen.
 * On submit → triggers micro-feedback via onComplete with showFeedback=true.
 */
export default function EveningSurvey({
  participantCode,
  studyDay,
  surveyType,
  windowOpenTime,
  windowCloseTime,
  onComplete,
}) {
  const { getSimulatedNow } = useSimulatedClock();
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [disrupted, setDisrupted] = useState(false);
  const [disruptionReasons, setDisruptionReasons] = useState([]);
  const [isReady, setIsReady] = useState(false);

  // Resume from in-progress survey on mount
  useEffect(() => {
    let cancelled = false;
    async function resume() {
      const inProgress = await getInProgressSurvey(participantCode, studyDay, 'E');
      if (!cancelled && inProgress && inProgress.itemValues) {
        setAnswers(inProgress.itemValues);
        if (inProgress.disruptedFlag) {
          setDisrupted(true);
          setDisruptionReasons(inProgress.itemValues._disruptionReasons || []);
        }
        const firstUnanswered = ITEMS.findIndex(
          (item) => {
            if (item.key === 'disrupted_flag') return false; // disruption is always "answerable"
            if (item.skippable) return false; // skippable items don't block
            return inProgress.itemValues[item.key] == null;
          }
        );
        setCurrentStep(firstUnanswered >= 0 ? firstUnanswered : ITEMS.length - 1);
      }
      if (!cancelled) setIsReady(true);
    }
    resume();
    return () => { cancelled = true; };
  }, [participantCode, studyDay]);

  // Auto-save partial response
  const autoSave = useCallback(
    async (updatedAnswers, isDisrupted, reasons) => {
      const itemVals = { ...updatedAnswers };
      if (reasons.length > 0) {
        itemVals._disruptionReasons = reasons;
      }
      await saveEmaResponse({
        participantCode,
        studyDay,
        surveyType: 'E',
        windowOpenTime: windowOpenTime instanceof Date
          ? windowOpenTime.toISOString()
          : windowOpenTime,
        submissionTime: null,
        itemValues: itemVals,
        disruptedFlag: isDisrupted,
        partialFlag: true,
        completed: false,
      });
    },
    [participantCode, studyDay, windowOpenTime]
  );

  const handleAnswer = useCallback(
    (key, value) => {
      setAnswers((prev) => {
        const updated = { ...prev, [key]: value };
        autoSave(updated, disrupted, disruptionReasons);
        return updated;
      });
    },
    [autoSave, disrupted, disruptionReasons]
  );

  const toggleDisrupted = useCallback(() => {
    setDisrupted((prev) => {
      const next = !prev;
      if (!next) {
        setDisruptionReasons([]);
        autoSave(answers, false, []);
      } else {
        autoSave(answers, true, disruptionReasons);
      }
      return next;
    });
  }, [autoSave, answers, disruptionReasons]);

  const toggleReason = useCallback(
    (reason) => {
      setDisruptionReasons((prev) => {
        const next = prev.includes(reason)
          ? prev.filter((r) => r !== reason)
          : [...prev, reason];
        autoSave(answers, disrupted, next);
        return next;
      });
    },
    [autoSave, answers, disrupted]
  );

  const handleNext = useCallback(async () => {
    if (currentStep < ITEMS.length - 1) {
      setCurrentStep((s) => s + 1);
    } else {
      // Final submit
      const now = getSimulatedNow();
      const itemVals = { ...answers };
      if (disruptionReasons.length > 0) {
        itemVals._disruptionReasons = disruptionReasons;
      }
      await saveEmaResponse({
        participantCode,
        studyDay,
        surveyType: 'E',
        windowOpenTime: windowOpenTime instanceof Date
          ? windowOpenTime.toISOString()
          : windowOpenTime,
        submissionTime: now.toISOString(),
        itemValues: itemVals,
        disruptedFlag: disrupted,
        partialFlag: false,
        completed: true,
      });
      await logCompliance({
        participantCode,
        studyDay,
        surveyType: 'E',
        status: disrupted ? 'disrupted' : 'submitted',
      });
      onComplete?.({ showFeedback: true });
    }
  }, [currentStep, answers, disrupted, disruptionReasons, participantCode, studyDay, windowOpenTime, getSimulatedNow, onComplete]);

  const handleBack = useCallback(() => {
    if (currentStep > 0) setCurrentStep((s) => s - 1);
  }, [currentStep]);

  if (!isReady) {
    return (
      <div className="screen-container animate-fade-in">
        <div className="flex-1 flex items-center justify-center">
          <p className="text-text-secondary animate-pulse-slow">Loading survey…</p>
        </div>
      </div>
    );
  }

  const item = ITEMS[currentStep];
  const currentValue = answers[item.key];
  // Disruption and freetext steps are always "proceed-able" (skippable)
  const canProceed =
    item.skippable || item.type === 'disruption'
      ? true
      : currentValue != null;

  return (
    <SurveyScreen
      questionNumber={currentStep + 1}
      totalQuestions={ITEMS.length}
      questionText={item.question}
      onNext={handleNext}
      onBack={currentStep > 0 ? handleBack : undefined}
      canGoNext={canProceed}
      isLast={currentStep === ITEMS.length - 1}
      variant="evening"
      subtitle="Evening Reflection"
    >
      {item.type === 'slider' && (
        <LikertSlider
          value={currentValue}
          onChange={(val) => handleAnswer(item.key, val)}
          min={1}
          max={7}
          minLabel={item.minLabel}
          maxLabel={item.maxLabel}
          variant="evening"
        />
      )}

      {item.type === 'time' && (
        <TimePicker
          value={currentValue || ''}
          onChange={(val) => handleAnswer(item.key, val)}
          label="Planned sleep time"
          id="evening-sleeptime"
        />
      )}

      {item.type === 'freetext' && (
        <div className="mt-2">
          <textarea
            className="input"
            rows={4}
            maxLength={item.maxLength}
            placeholder="Write anything — or skip this…"
            value={currentValue || ''}
            onChange={(e) => handleAnswer(item.key, e.target.value)}
            style={{ resize: 'none' }}
          />
          <p className="text-xs text-text-secondary mt-2 text-right">
            {(currentValue || '').length}/{item.maxLength}
          </p>
        </div>
      )}

      {item.type === 'disruption' && (
        <div className="mt-2">
          {/* Toggle checkbox */}
          <label className="checkbox-wrapper">
            <input
              type="checkbox"
              checked={disrupted}
              onChange={toggleDisrupted}
            />
            <div>
              <span className="text-sm font-medium text-text-primary">
                Yes, today was disrupted
              </span>
              <p className="text-xs text-text-secondary mt-0.5">
                Mark if your routine was significantly affected today
              </p>
            </div>
          </label>

          {/* Reason chips */}
          {disrupted && (
            <div className="mt-4 animate-fade-in">
              <p className="text-sm font-medium text-text-secondary mb-3">
                What caused the disruption?
              </p>
              <div className="flex flex-wrap gap-2">
                {DISRUPTION_REASONS.map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => toggleReason(reason)}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                      disruptionReasons.includes(reason)
                        ? 'bg-secondary text-white shadow-md'
                        : 'bg-secondary/10 text-secondary hover:bg-secondary/20'
                    }`}
                  >
                    {reason}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </SurveyScreen>
  );
}
