import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

import { updateParticipant, getActiveParticipant } from '../../../data/participantRepo';

const GENDER_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
];

export default function DemographicsPage() {
  const navigate = useNavigate();

  const [yearMbbs, setYearMbbs] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('');
  const [wakeTime, setWakeTime] = useState('');
  const [sleepTime, setSleepTime] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isValid =
    yearMbbs !== '' &&
    age !== '' &&
    Number(age) >= 18 &&
    Number(age) <= 30 &&
    gender !== '' &&
    wakeTime !== '' &&
    sleepTime !== '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isValid || submitting) return;
    setSubmitting(true);
    setError('');

    try {
      const code = localStorage.getItem('mindtrace_activeCode');
      if (!code) {
        // Fallback: try to get active participant
        const p = await getActiveParticipant();
        if (!p) throw new Error('No active participant found');
        localStorage.setItem('mindtrace_activeCode', p.participantCode);
      }

      const participantCode = localStorage.getItem('mindtrace_activeCode');
      await updateParticipant(participantCode, {
        yearMbbs: Number(yearMbbs),
        age: Number(age),
        gender,
      });

      // Store wake/sleep times in localStorage for later baseline scoring
      localStorage.setItem('mindtrace_wakeTime', wakeTime);
      localStorage.setItem('mindtrace_sleepTime', sleepTime);

      navigate('/baseline/meq');
    } catch (err) {
      console.error('Failed to save demographics:', err);
      setError('Something went wrong. Please try again.');
      setSubmitting(false);
    }
  };

  const hasActiveCode = typeof window !== 'undefined' && localStorage.getItem('mindtrace_activeCode');

  return (
    <div className="screen-container animate-fade-in relative">
      {/* Settings gear */}
      {hasActiveCode && (
        <div className="absolute top-4 right-4 z-50">
          <Link to="/settings" className="p-2 rounded-full hover:bg-primary-light text-primary transition-all duration-200 block">
            ⚙️
          </Link>
        </div>
      )}
      {/* Header */}
      <header className="text-center pt-6 pb-4">

        <div className="flex items-center justify-center gap-2 mb-2">
          <div className="w-9 h-9 rounded-xl bg-secondary flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">
            About You
          </h1>
        </div>
        <p className="text-text-secondary text-sm leading-relaxed max-w-xs mx-auto">
          Tell us a little about yourself to personalise your study experience.
        </p>
      </header>

      {/* Progress */}
      <div className="flex items-center gap-3 mb-6 px-1">
        <span className="text-xs font-semibold text-primary bg-primary-light px-2.5 py-1 rounded-full">
          Step 1 of 3
        </span>
        <div className="progress-bar-track flex-1">
          <div className="progress-bar-fill bg-secondary" style={{ width: '33%' }} />
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-5 flex-1">
        {/* Year of MBBS */}
        <div className="card animate-slide-up" style={{ animationDelay: '0ms' }}>
          <label htmlFor="yearMbbs" className="block text-sm font-semibold text-text-primary mb-2">
            Year of MBBS
          </label>
          <select
            id="yearMbbs"
            value={yearMbbs}
            onChange={(e) => setYearMbbs(e.target.value)}
            className="input"
            required
          >
            <option value="" disabled>Select your year</option>
            <option value="1">1st Year</option>
            <option value="2">2nd Year</option>
            <option value="3">3rd Year</option>
            <option value="4">4th Year</option>
          </select>
        </div>

        {/* Age */}
        <div className="card animate-slide-up" style={{ animationDelay: '60ms' }}>
          <label htmlFor="age" className="block text-sm font-semibold text-text-primary mb-2">
            Age
          </label>
          <input
            type="number"
            id="age"
            value={age}
            onChange={(e) => setAge(e.target.value)}
            min={18}
            max={30}
            placeholder="18–30"
            className="input"
            required
          />
          {age !== '' && (Number(age) < 18 || Number(age) > 30) && (
            <p className="text-xs text-danger mt-1.5">Age must be between 18 and 30.</p>
          )}
        </div>

        {/* Gender */}
        <div className="card animate-slide-up" style={{ animationDelay: '120ms' }}>
          <p className="text-sm font-semibold text-text-primary mb-3">Gender</p>
          <div className="flex flex-col gap-2.5">
            {GENDER_OPTIONS.map((opt) => (
              <label
                key={opt.value}
                className={`flex items-center gap-2.5 rounded-xl border-2 py-3 px-4 cursor-pointer transition-all min-h-[48px] ${
                  gender === opt.value
                    ? 'border-primary bg-primary-light text-primary font-semibold'
                    : 'border-border bg-surface text-text-secondary hover:border-primary/40'
                }`}
              >
                <input
                  type="radio"
                  name="gender"
                  value={opt.value}
                  checked={gender === opt.value}
                  onChange={() => setGender(opt.value)}
                  className="sr-only"
                />
                <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                  gender === opt.value ? 'border-primary' : 'border-border'
                }`}>
                  {gender === opt.value && (
                    <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                  )}
                </span>
                <span className="text-sm">{opt.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Wake & Sleep Times */}
        <div className="card animate-slide-up" style={{ animationDelay: '180ms' }}>
          <p className="text-sm font-semibold text-text-primary mb-3">
            Typical Sleep Schedule
          </p>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="wakeTime" className="block text-xs font-medium text-text-secondary mb-1.5">
                Wake time
              </label>
              <input
                type="time"
                id="wakeTime"
                value={wakeTime}
                onChange={(e) => setWakeTime(e.target.value)}
                className="input text-center font-medium"
                required
              />
            </div>
            <div>
              <label htmlFor="sleepTime" className="block text-xs font-medium text-text-secondary mb-1.5">
                Sleep time
              </label>
              <input
                type="time"
                id="sleepTime"
                value={sleepTime}
                onChange={(e) => setSleepTime(e.target.value)}
                className="input text-center font-medium"
                required
              />
            </div>
          </div>
        </div>

        {/* Phone number — UI only, not persisted */}
        <div className="card animate-slide-up" style={{ animationDelay: '240ms' }}>
          <label htmlFor="phone" className="block text-sm font-semibold text-text-primary mb-1">
            Phone Number
          </label>
          <p className="text-xs text-text-secondary mb-2.5 leading-relaxed">
            Used for reminder simulation. Stored locally, never sent to any real service.
          </p>
          <input
            type="tel"
            id="phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 XXXXX XXXXX"
            className="input"
          />
        </div>

        {/* Error */}
        {error && (
          <div className="px-3 py-2 rounded-xl bg-danger/10 text-danger text-sm font-medium animate-fade-in">
            {error}
          </div>
        )}

        {/* Submit */}
        <div className="pt-2 pb-8">
          <button
            type="submit"
            disabled={!isValid || submitting}
            className="btn btn-primary w-full text-base"
          >
            {submitting ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Saving…
              </span>
            ) : (
              'Continue to Questionnaire'
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
