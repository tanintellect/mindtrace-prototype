import React, { useState, useEffect, useCallback, useMemo } from 'react';
import SurveyScreen from '../../../components/SurveyScreen';
import LikertSlider from '../../../components/LikertSlider';
import { saveEmaResponse, getInProgressSurvey } from '../../../data/emaRepo';
import { logCompliance } from '../../../data/complianceRepo';
import { useSimulatedClock } from '../../../contexts/SimulatedClockContext';

const ALL_ITEMS = [
  {
    key: 'afternoon_rum',
    question: 'Over the past few hours, how much have you been going over problems or upsetting events in your mind?',
    type: 'slider',
    minLabel: 'Not at all',
    maxLabel: 'Very much',
  },
  {
    key: 'afternoon_IU',
    question: 'How uncertain or unsettled do you feel about things right now?',
    type: 'slider',
    minLabel: 'Not at all',
    maxLabel: 'Very much',
  },
  {
    key: 'afternoon_proc_binary',
    question: 'Have you been putting off any academic tasks you intended to do today?',
    type: 'buttons',
    options: ['Yes', 'No', 'N/A'],
  },
  {
    key: 'afternoon_proc_hrs',
    question: 'Roughly how many hours have you delayed so far today?',
    type: 'dropdown',
    options: ['<1hr', '1–2hrs', '2–4hrs', '4+hrs'],
    conditional: true, // shown only if afternoon_proc_binary === 'Yes'
  },
  {
    key: 'afternoon_SMuse',
    question: 'How much have you been scrolling or engaging with social media today (not for study)?',
    type: 'slider',
    minLabel: 'Not at all',
    maxLabel: 'Very much',
  },
  {
    key: 'afternoon_SMR',
    question: 'When you use social media, how often do you find yourself comparing yourself to others or ruminating on what you see?',
    type: 'slider',
    minLabel: 'Not at all',
    maxLabel: 'Very much',
  },
  {
    key: 'afternoon_focus',
    question: 'How concentrated or focused have you been on your work this afternoon?',
    type: 'slider',
    minLabel: 'Not at all',
    maxLabel: 'Very much',
  },
];

/**
 * Afternoon EMA Survey — 7 items (with conditional proc_hrs), one per screen.
 */
export default function AfternoonSurvey({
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
  const [isReady, setIsReady] = useState(false);

  // Build visible items list based on skip logic
  const visibleItems = useMemo(() => {
    return ALL_ITEMS.filter((item) => {
      if (item.key === 'afternoon_proc_hrs') {
        return answers.afternoon_proc_binary === 'Yes';
      }
      return true;
    });
  }, [answers.afternoon_proc_binary]);

  // Resume from in-progress survey on mount
  useEffect(() => {
    let cancelled = false;
    async function resume() {
      const inProgress = await getInProgressSurvey(participantCode, studyDay, 'A');
      if (!cancelled && inProgress && inProgress.itemValues) {
        setAnswers(inProgress.itemValues);
        // Find first unanswered visible item
        const items = ALL_ITEMS.filter((item) => {
          if (item.key === 'afternoon_proc_hrs') {
            return inProgress.itemValues.afternoon_proc_binary === 'Yes';
          }
          return true;
        });
        const firstUnanswered = items.findIndex(
          (item) => inProgress.itemValues[item.key] == null
        );
        setCurrentStep(firstUnanswered >= 0 ? firstUnanswered : items.length - 1);
      }
      if (!cancelled) setIsReady(true);
    }
    resume();
    return () => { cancelled = true; };
  }, [participantCode, studyDay]);

  // Auto-save partial response
  const autoSave = useCallback(
    async (updatedAnswers) => {
      await saveEmaResponse({
        participantCode,
        studyDay,
        surveyType: 'A',
        windowOpenTime: windowOpenTime instanceof Date
          ? windowOpenTime.toISOString()
          : windowOpenTime,
        submissionTime: null,
        itemValues: updatedAnswers,
        disruptedFlag: false,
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
        // Clear proc_hrs if proc_binary changed to No or N/A
        if (key === 'afternoon_proc_binary' && value !== 'Yes') {
          delete updated.afternoon_proc_hrs;
        }
        autoSave(updated);
        return updated;
      });
    },
    [autoSave]
  );

  const handleNext = useCallback(async () => {
    if (currentStep < visibleItems.length - 1) {
      setCurrentStep((s) => s + 1);
    } else {
      // Final submit
      const now = getSimulatedNow();
      await saveEmaResponse({
        participantCode,
        studyDay,
        surveyType: 'A',
        windowOpenTime: windowOpenTime instanceof Date
          ? windowOpenTime.toISOString()
          : windowOpenTime,
        submissionTime: now.toISOString(),
        itemValues: answers,
        disruptedFlag: false,
        partialFlag: false,
        completed: true,
      });
      await logCompliance({
        participantCode,
        studyDay,
        surveyType: 'A',
        status: 'submitted',
      });
      onComplete?.();
    }
  }, [currentStep, visibleItems, answers, participantCode, studyDay, windowOpenTime, getSimulatedNow, onComplete]);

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

  const item = visibleItems[currentStep];
  const currentValue = answers[item.key];
  const canProceed = currentValue != null;

  return (
    <SurveyScreen
      questionNumber={currentStep + 1}
      totalQuestions={visibleItems.length}
      questionText={item.question}
      onNext={handleNext}
      onBack={currentStep > 0 ? handleBack : undefined}
      canGoNext={canProceed}
      isLast={currentStep === visibleItems.length - 1}
      variant="afternoon"
      subtitle="Afternoon Check-in"
    >
      {item.type === 'slider' && (
        <LikertSlider
          value={currentValue}
          onChange={(val) => handleAnswer(item.key, val)}
          min={1}
          max={7}
          minLabel={item.minLabel}
          maxLabel={item.maxLabel}
          variant="afternoon"
        />
      )}

      {item.type === 'buttons' && (
        <div className="flex flex-col gap-3 mt-2">
          {item.options.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => handleAnswer(item.key, opt)}
              className={`btn w-full text-left transition-all ${
                currentValue === opt
                  ? 'bg-accent-afternoon text-white shadow-md'
                  : 'btn-outline border-accent-afternoon/40 text-text-primary hover:bg-accent-afternoon/10'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      )}

      {item.type === 'dropdown' && (
        <div className="mt-2">
          <select
            className="input"
            value={currentValue || ''}
            onChange={(e) => handleAnswer(item.key, e.target.value)}
          >
            <option value="" disabled>
              Select an option…
            </option>
            {item.options.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      )}
    </SurveyScreen>
  );
}
