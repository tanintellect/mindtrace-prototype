import React, { useState, useEffect, useCallback } from 'react';
import SurveyScreen from '../../../components/SurveyScreen';
import LikertSlider from '../../../components/LikertSlider';
import TimePicker from '../../../components/TimePicker';
import { saveEmaResponse, getInProgressSurvey } from '../../../data/emaRepo';
import { logCompliance } from '../../../data/complianceRepo';
import { useSimulatedClock } from '../../../contexts/SimulatedClockContext';

const ITEMS = [
  {
    key: 'morning_rest',
    question: 'How rested do you feel this morning?',
    type: 'slider',
    minLabel: 'Not at all rested',
    maxLabel: 'Very rested',
  },
  {
    key: 'morning_rum',
    question: 'How much have you been thinking about your problems or feelings this morning?',
    type: 'slider',
    minLabel: 'Not at all',
    maxLabel: 'Very much',
  },
  {
    key: 'morning_motiv',
    question: 'How motivated do you feel to study or complete academic tasks right now?',
    type: 'slider',
    minLabel: 'Not at all',
    maxLabel: 'Very much',
  },
  {
    key: 'morning_waketime',
    question: 'Roughly what time did you wake up today?',
    type: 'time',
  },
];

/**
 * Morning EMA Survey — 4 items, one per screen.
 * Auto-saves after each answer; resumes from in-progress state on mount.
 */
export default function MorningSurvey({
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

  // Resume from in-progress survey on mount
  useEffect(() => {
    let cancelled = false;
    async function resume() {
      const inProgress = await getInProgressSurvey(participantCode, studyDay, 'M');
      if (!cancelled && inProgress && inProgress.itemValues) {
        setAnswers(inProgress.itemValues);
        // Jump to the first unanswered item
        const firstUnanswered = ITEMS.findIndex(
          (item) => inProgress.itemValues[item.key] == null
        );
        setCurrentStep(firstUnanswered >= 0 ? firstUnanswered : ITEMS.length - 1);
      }
      if (!cancelled) setIsReady(true);
    }
    resume();
    return () => { cancelled = true; };
  }, [participantCode, studyDay]);

  // Auto-save partial response whenever answers change
  const autoSave = useCallback(
    async (updatedAnswers) => {
      await saveEmaResponse({
        participantCode,
        studyDay,
        surveyType: 'M',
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
        autoSave(updated);
        return updated;
      });
    },
    [autoSave]
  );

  const handleNext = useCallback(async () => {
    if (currentStep < ITEMS.length - 1) {
      setCurrentStep((s) => s + 1);
    } else {
      // Final submit
      const now = getSimulatedNow();
      await saveEmaResponse({
        participantCode,
        studyDay,
        surveyType: 'M',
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
        surveyType: 'M',
        status: 'submitted',
      });
      onComplete?.();
    }
  }, [currentStep, answers, participantCode, studyDay, windowOpenTime, getSimulatedNow, onComplete]);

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
  const canProceed = currentValue != null;

  return (
    <SurveyScreen
      questionNumber={currentStep + 1}
      totalQuestions={ITEMS.length}
      questionText={item.question}
      onNext={handleNext}
      onBack={currentStep > 0 ? handleBack : undefined}
      canGoNext={canProceed}
      isLast={currentStep === ITEMS.length - 1}
      variant="morning"
      subtitle="Morning Check-in"
    >
      {item.type === 'slider' && (
        <LikertSlider
          value={currentValue}
          onChange={(val) => handleAnswer(item.key, val)}
          min={1}
          max={7}
          minLabel={item.minLabel}
          maxLabel={item.maxLabel}
          variant="morning"
        />
      )}
      {item.type === 'time' && (
        <TimePicker
          value={currentValue || ''}
          onChange={(val) => handleAnswer(item.key, val)}
          label="Wake-up time"
          id="morning-waketime"
        />
      )}
    </SurveyScreen>
  );
}
