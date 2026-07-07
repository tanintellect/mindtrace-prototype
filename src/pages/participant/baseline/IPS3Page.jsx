import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import LikertSlider from '../../../components/LikertSlider';
import ProgressBar from '../../../components/ProgressBar';

/* ─── IPS-3 Items ─── */
const IPS_ITEMS = [
  'I intended to complete a task but ended up not doing it.',
  'I delayed starting things until it was too late.',
  'I put off things I should have done today.',
];

export default function IPS3Page() {
  const navigate = useNavigate();
  const [answers, setAnswers] = useState(Array(IPS_ITEMS.length).fill(null));

  const allAnswered = answers.every((a) => a != null);

  const handleChange = (index, value) => {
    const updated = [...answers];
    updated[index] = value;
    setAnswers(updated);
  };

  const handleSubmit = () => {
    if (!allAnswered) return;
    const total = answers.reduce((sum, v) => sum + v, 0);
    localStorage.setItem('mindtrace_ips3_total', String(total));
    navigate('/baseline/complete');
  };

  return (
    <div className="screen-container animate-fade-in">
      {/* Header */}
      <div className="mb-2">
        <ProgressBar current={1} total={1} showLabel={false} />
      </div>

      <p className="text-xs font-medium text-text-secondary uppercase tracking-wide mt-3 mb-1">
        IPS-3 · Procrastination
      </p>

      <div className="flex-1 flex flex-col py-4">
        {/* Instruction */}
        <div className="card bg-primary-light border border-primary/20 mb-6">
          <h2 className="text-lg font-semibold text-text-primary leading-relaxed">
            How often do you experience each of the following?
          </h2>
        </div>

        {/* All 3 items on one screen */}
        <div className="flex flex-col gap-6">
          {IPS_ITEMS.map((item, idx) => (
            <div key={idx} className="card">
              <p className="text-sm font-medium text-text-primary mb-1">
                {idx + 1}. {item}
              </p>
              <LikertSlider
                value={answers[idx]}
                onChange={(v) => handleChange(idx, v)}
                min={1}
                max={5}
                minLabel="Very rarely"
                maxLabel="Very frequently"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Submit */}
      <div className="pt-4 pb-2">
        <button
          className="btn btn-primary w-full"
          onClick={handleSubmit}
          disabled={!allAnswered}
        >
          Submit
        </button>
      </div>
    </div>
  );
}
