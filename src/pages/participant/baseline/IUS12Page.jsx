import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import LikertSlider from '../../../components/LikertSlider';
import SurveyScreen from '../../../components/SurveyScreen';

/* ─── IUS-12 Items ─── */
const IUS_ITEMS = [
  'Unforeseen events upset me greatly.',
  'It frustrates me not having all the information I need.',
  'Uncertainty keeps me from living a full life.',
  'One should always look ahead so as to avoid surprises.',
  'A small unforeseen event can spoil everything, even with the best of planning.',
  'When it\'s time to act, uncertainty paralyses me.',
  'When I am uncertain, I can\'t function very well.',
  'I always want to know what the future has in store for me.',
  'I can\'t stand being taken by surprise.',
  'The smallest doubt can stop me from acting.',
  'I should be able to organise everything in advance.',
  'I must get away from all uncertain situations.',
];

export default function IUS12Page() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState(Array(IUS_ITEMS.length).fill(null));

  const isLast = step === IUS_ITEMS.length - 1;

  const handleChange = (value) => {
    const updated = [...answers];
    updated[step] = value;
    setAnswers(updated);
  };

  const handleNext = () => {
    if (isLast) {
      // Compute total (sum of all responses)
      const total = answers.reduce((sum, v) => sum + v, 0);
      localStorage.setItem('mindtrace_ius12_total', String(total));
      navigate('/baseline/rrs10');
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
      totalQuestions={IUS_ITEMS.length}
      questionText={IUS_ITEMS[step]}
      onNext={handleNext}
      onBack={step > 0 ? handleBack : undefined}
      canGoNext={answers[step] != null}
      isLast={isLast}
      subtitle="IUS-12 · Uncertainty Tolerance"
    >
      <LikertSlider
        key={step} // Reset slider state when step changes
        value={answers[step]}
        onChange={handleChange}
        min={1}
        max={5}
        minLabel="Not at all characteristic of me"
        maxLabel="Entirely characteristic of me"
      />
    </SurveyScreen>
  );
}
