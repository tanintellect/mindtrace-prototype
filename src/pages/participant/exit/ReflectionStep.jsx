import React, { useState } from 'react';

export default function ReflectionStep({ onComplete }) {
  const [text1, setText1] = useState('');
  const [text2, setText2] = useState('');
  const [text3, setText3] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    onComplete(text1, text2, text3);
  };

  return (
    <div className="screen-container animate-fade-in justify-center">
      <div className="card mb-6">
        <h1 className="text-xl font-bold text-text-primary mb-2">
          Exit Reflection
        </h1>
        <p className="text-text-secondary text-sm leading-relaxed">
          These brief, optional questions help us understand your personal experiences during the study. You can leave them blank or write as much as you like (up to 300 characters each).
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card bg-surface border border-border">
          <label className="block text-sm font-semibold text-text-primary mb-2">
            1. What stood out to you most about this experience?
          </label>
          <textarea
            value={text1}
            onChange={(e) => setText1(e.target.value.slice(0, 300))}
            rows={3}
            placeholder="Your thoughts..."
            className="input"
          />
          <div className="text-right text-[10px] text-text-secondary mt-1">
            {text1.length} / 300 chars
          </div>
        </div>

        <div className="card bg-surface border border-border">
          <label className="block text-sm font-semibold text-text-primary mb-2">
            2. Did you notice any patterns in your daily habits during the study?
          </label>
          <textarea
            value={text2}
            onChange={(e) => setText2(e.target.value.slice(0, 300))}
            rows={3}
            placeholder="Your thoughts..."
            className="input"
          />
          <div className="text-right text-[10px] text-text-secondary mt-1">
            {text2.length} / 300 chars
          </div>
        </div>

        <div className="card bg-surface border border-border">
          <label className="block text-sm font-semibold text-text-primary mb-2">
            3. Is there anything else you'd like to share about your experience?
          </label>
          <textarea
            value={text3}
            onChange={(e) => setText3(e.target.value.slice(0, 300))}
            rows={3}
            placeholder="Your thoughts..."
            className="input"
          />
          <div className="text-right text-[10px] text-text-secondary mt-1">
            {text3.length} / 300 chars
          </div>
        </div>

        <button type="submit" className="btn btn-primary w-full py-3 text-lg font-bold">
          Submit & Continue
        </button>
      </form>
    </div>
  );
}
