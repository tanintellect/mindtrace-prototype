import React from 'react';

export default function DebriefReveal({ onComplete }) {
  return (
    <div className="screen-container justify-center animate-fade-in">
      <div className="card border-primary/20 bg-primary-light/50 p-6 mb-6">
        <h1 className="text-xl font-bold text-primary mb-4">
          Study Debrief: Full Aims Revealed
        </h1>
        
        <div className="space-y-4 text-sm text-text-primary leading-relaxed">
          <p>
            Thank you for participating! Now that you have completed the daily tracking phase of the study, we would like to share the full research goals with you.
          </p>
          <p>
            This study is designed to explore the relationships between a student's <strong>chronotype (morningness/eveningness)</strong>, their levels of <strong>procrastination</strong>, their <strong>intolerance of uncertainty</strong>, and their tendency to <strong>ruminate</strong> (dwell on negative thoughts).
          </p>
          <p>
            <strong>Why did we use partial disclosure?</strong>
            <br />
            At the beginning, we informed you that this study was about general daily academic experiences. We did not specify that we were measuring rumination and procrastination. This partial disclosure was necessary to reduce response bias: if participants are acutely aware that their negative thoughts and task delay are being tracked, they might unconsciously alter their natural behaviors or reports (the Hawthorne effect). Nothing stated to you was false.
          </p>
          <p>
            By looking at these variables together over a 14-day period, we hope to understand how sleep rhythms and cognitive styles interact to affect academic wellness and coping mechanisms among medical students.
          </p>
        </div>
      </div>

      <button
        onClick={onComplete}
        className="btn btn-primary w-full py-3 text-lg font-bold"
      >
        I Understand & Continue
      </button>
    </div>
  );
}
