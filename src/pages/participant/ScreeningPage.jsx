import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';


/* ─── Screening questions ─── */
const QUESTIONS = [
  {
    id: 'q1',
    text: 'Are you currently enrolled in MBBS 1st, 2nd, or 3rd year?',
    eligibleAnswer: 'yes',
  },
  {
    id: 'q2',
    text: 'Are you between 18 and 30 years of age?',
    eligibleAnswer: 'yes',
  },
  {
    id: 'q3',
    text: 'Do you have a smartphone with internet access?',
    eligibleAnswer: 'yes',
  },
  {
    id: 'q4',
    text: 'Do you use social media (WhatsApp, Instagram, YouTube, etc.) at least occasionally?',
    eligibleAnswer: 'yes',
  },
  {
    id: 'q5',
    text: 'Are you currently receiving treatment for a diagnosed major psychiatric condition or a diagnosed sleep disorder?',
    eligibleAnswer: 'no',
  },
];

export default function ScreeningPage() {
  const navigate = useNavigate();
  const [answers, setAnswers] = useState({});
  const [rejected, setRejected] = useState(false);
  const [logoTaps, setLogoTaps] = useState(0);

  const allAnswered = QUESTIONS.every((q) => answers[q.id] !== undefined);

  const handleLogoClick = () => {
    setLogoTaps((prev) => {
      const next = prev + 1;
      if (next >= 5) {
        localStorage.setItem('mindtrace_devMode', 'true');
        navigate('/dev');
      }
      return next;
    });
  };

  const handleChange = (qId, value) => {
    setAnswers((prev) => ({ ...prev, [qId]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const eligible = QUESTIONS.every((q) => answers[q.id] === q.eligibleAnswer);
    if (eligible) {
      navigate('/consent');
    } else {
      setRejected(true);
    }
  };

  const handleReturnToStart = () => {
    setAnswers({});
    setRejected(false);
    navigate('/welcome');
  };

  /* ── Rejection Screen ── */
  if (rejected) {
    return (
      <div className="screen-container items-center justify-center animate-fade-in">
        <div className="card card-elevated text-center max-w-sm w-full">
          {/* Icon */}
          <div className="w-16 h-16 rounded-full bg-danger/10 flex items-center justify-center mx-auto mb-5">
            <svg className="w-8 h-8 text-danger" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>

          <h2 className="text-xl font-bold text-text-primary mb-3">
            Not Eligible
          </h2>
          <p className="text-text-secondary leading-relaxed mb-8">
            Thank you for your interest. Unfortunately you do not meet the
            eligibility criteria for this study.
          </p>

          <button
            type="button"
            className="btn btn-secondary w-full"
            onClick={handleReturnToStart}
          >
            Return to start
          </button>
        </div>
      </div>
    );
  }

  /* ── Main Screening Form ── */
  return (
    <div className="screen-container animate-fade-in relative">
      {/* Floating Settings gear to researcher portal */}
      <div className="absolute top-4 right-4 z-50">
        <Link 
          to="/researcher" 
          className="p-2 rounded-full hover:bg-primary-light text-primary transition-all duration-200 block"
          title="Researcher Dashboard View"
        >
          ⚙️
        </Link>
      </div>

      {/* Header */}
      <header className="text-center pt-6 pb-4">
        <div 
          className="flex items-center justify-center gap-2 mb-2 cursor-pointer select-none"
          onClick={handleLogoClick}
          title="Tap 5 times to enter Dev Mode"
        >
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714a2.25 2.25 0 00.659 1.591L19 14.5M14.25 3.104c.251.023.501.05.75.082M19 14.5l-2.47 2.47a2.25 2.25 0 01-1.591.659H9.061a2.25 2.25 0 01-1.591-.659L5 14.5m14 0V17a2 2 0 01-2 2H7a2 2 0 01-2-2v-2.5" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">
            MindTrace
          </h1>
        </div>
        <p className="text-text-secondary text-sm leading-relaxed max-w-xs mx-auto">
          Before we begin, let's confirm your eligibility for this study.
        </p>
      </header>

      {/* Progress indicator */}
      <div className="flex items-center gap-2 mb-6 px-1">
        <div className="progress-bar-track flex-1">
          <div
            className="progress-bar-fill bg-primary"
            style={{
              width: `${(Object.keys(answers).length / QUESTIONS.length) * 100}%`,
            }}
          />
        </div>
        <span className="text-xs font-medium text-text-secondary whitespace-nowrap">
          {Object.keys(answers).length}/{QUESTIONS.length}
        </span>
      </div>

      {/* Questions */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 flex-1">
        {QUESTIONS.map((q, idx) => (
          <div
            key={q.id}
            className="card animate-slide-up"
            style={{ animationDelay: `${idx * 60}ms` }}
          >
            <p className="text-sm font-semibold text-text-primary mb-4 leading-relaxed">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold mr-2">
                {idx + 1}
              </span>
              {q.text}
            </p>

            <div className="flex gap-3">
              {/* Yes */}
              <label
                className={`flex-1 flex items-center justify-center gap-2 rounded-xl border-2 py-3 px-4 cursor-pointer transition-all min-h-[48px] ${
                  answers[q.id] === 'yes'
                    ? 'border-primary bg-primary-light text-primary font-semibold'
                    : 'border-border bg-surface text-text-secondary hover:border-primary/40'
                }`}
              >
                <input
                  type="radio"
                  name={q.id}
                  value="yes"
                  checked={answers[q.id] === 'yes'}
                  onChange={() => handleChange(q.id, 'yes')}
                  className="sr-only"
                />
                <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                  answers[q.id] === 'yes' ? 'border-primary' : 'border-border'
                }`}>
                  {answers[q.id] === 'yes' && (
                    <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                  )}
                </span>
                Yes
              </label>

              {/* No */}
              <label
                className={`flex-1 flex items-center justify-center gap-2 rounded-xl border-2 py-3 px-4 cursor-pointer transition-all min-h-[48px] ${
                  answers[q.id] === 'no'
                    ? 'border-primary bg-primary-light text-primary font-semibold'
                    : 'border-border bg-surface text-text-secondary hover:border-primary/40'
                }`}
              >
                <input
                  type="radio"
                  name={q.id}
                  value="no"
                  checked={answers[q.id] === 'no'}
                  onChange={() => handleChange(q.id, 'no')}
                  className="sr-only"
                />
                <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                  answers[q.id] === 'no' ? 'border-primary' : 'border-border'
                }`}>
                  {answers[q.id] === 'no' && (
                    <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                  )}
                </span>
                No
              </label>
            </div>
          </div>
        ))}

        {/* Submit */}
        <div className="pt-2 pb-8">
          <button
            type="submit"
            disabled={!allAnswered}
            className="btn btn-primary w-full text-base"
          >
            Check Eligibility
          </button>
        </div>
      </form>
    </div>
  );
}
