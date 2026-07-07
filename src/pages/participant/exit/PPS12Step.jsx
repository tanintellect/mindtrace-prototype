import React, { useState } from 'react';
import SurveyScreen from '../../../components/SurveyScreen';
import LikertSlider from '../../../components/LikertSlider';

const PPS_ITEMS = [
  'I frequently delay making important decisions.',
  'I postpone starting tasks until the last minute.',
  'I delay making tough decisions.',
  'I put off responding to emails or messages.',
  'I tend to waste time on unimportant things.',
  'I delay tasks even when I know they are important.',
  'I often avoid starting challenging work.',
  'I find excuses to put things off.',
  'I wait until pressure builds before acting.',
  'I postpone tasks that require a lot of effort.',
  'I put off doing things I find boring.',
  'I delay starting tasks I am unsure about.',
];

export default function PPS12Step({ onComplete }) {
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState(Array(PPS_ITEMS.length).fill(null));

  const handleSliderChange = (val) => {
    setAnswers(prev => {
      const updated = [...prev];
      updated[currentStep] = val;
      return updated;
    });
  };

  const handleNext = () => {
    if (currentStep < PPS_ITEMS.length - 1) {
      setCurrentStep(s => s + 1);
    } else {
      const total = answers.reduce((sum, val) => sum + val, 0);
      onComplete(total, answers);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(s => s - 1);
    }
  };

  const currentValue = answers[currentStep];
  const canGoNext = currentValue != null;

  return (
    <SurveyScreen
      questionNumber={currentStep + 1}
      totalQuestions={PPS_ITEMS.length}
      questionText={PPS_ITEMS[currentStep]}
      onNext={handleNext}
      onBack={currentStep > 0 ? handleBack : undefined}
      canGoNext={canGoNext}
      isLast={currentStep === PPS_ITEMS.length - 1}
      variant="primary"
      subtitle="Academic Decisions & Procrastination (PPS-12)"
    >
      <LikertSlider
        value={currentValue}
        onChange={handleSliderChange}
        min={1}
        max={5}
        minLabel="Strongly disagree"
        maxLabel="Strongly agree"
        variant="primary"
      />
    </SurveyScreen>
  );
}
