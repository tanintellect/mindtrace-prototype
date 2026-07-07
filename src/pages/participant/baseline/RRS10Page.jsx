import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import LikertSlider from '../../../components/LikertSlider';
import SurveyScreen from '../../../components/SurveyScreen';

/* ─── RRS-10 Items ─── */
const RRS_ITEMS = [
  'Think about how alone you feel.',
  'Think "I won\'t be able to do my job if I don\'t snap out of this."',
  'Think about your feelings of fatigue and achiness.',
  'Think about how hard it is to concentrate.',
  'Think "What am I doing to deserve this?"',
  'Think about how passive and unmotivated you feel.',
  'Analyse recent events to try to understand why you are depressed.',
  'Think about how you don\'t seem to feel anything anymore.',
  'Think "Why can\'t I get going?"',
  'Think "Why do I always react this way?"',
];

export default function RRS10Page() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState(Array(RRS_ITEMS.length).fill(null));

  const isLast = step === RRS_ITEMS.length - 1;

  const handleChange = (value) => {
    const updated = [...answers];
    updated[step] = value;
    setAnswers(updated);
  };

  const handleNext = () => {
    if (isLast) {
      // Compute total (sum of all responses)
      const total = answers.reduce((sum, v) => sum + v, 0);
      localStorage.setItem('mindtrace_rrs10_total', String(total));
      navigate('/baseline/ips3');
    } else {
      setStep((s) => s + 1);
    }
  };

  const handleBack = () => {
    if (step > 0) setStep((s) => s - 1);
  };

  return (
    <SurveyScreen
      questionNumber={step + 1}
      totalQuestions={RRS_ITEMS.length}
      questionText={RRS_ITEMS[step]}
      onNext={handleNext}
      onBack={step > 0 ? handleBack : undefined}
      canGoNext={answers[step] != null}
      isLast={isLast}
      subtitle="RRS-10 · Rumination"
    >
      <div className="mt-2">
        <p className="text-xs text-text-secondary text-center mb-4 italic">
          When you feel down, sad, or depressed, how often do you…
        </p>
        <LikertSlider
          key={step} // Reset slider state when step changes
          value={answers[step]}
          onChange={handleChange}
          min={1}
          max={4}
          minLabel="Almost never"
          maxLabel="Almost always"
        />
      </div>
    </SurveyScreen>
  );
}
