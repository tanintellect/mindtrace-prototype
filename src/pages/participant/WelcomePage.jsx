import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

export default function WelcomePage() {
  const navigate = useNavigate();
  const [logoTaps, setLogoTaps] = useState(0);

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

  return (
    <div className="screen-container justify-center items-center relative animate-fade-in">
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

      <div className="card card-elevated text-center max-w-sm w-full py-8 px-6 flex flex-col items-center">
        {/* MindTrace Logo */}
        <div 
          onClick={handleLogoClick}
          className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center mb-6 shadow-md shadow-primary/20 cursor-pointer select-none"
          title="Tap 5 times to enter Dev Mode"
        >
          <svg className="w-9 h-9 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714a2.25 2.25 0 00.659 1.591L19 14.5M14.25 3.104c.251.023.501.05.75.082M19 14.5l-2.47 2.47a2.25 2.25 0 01-1.591.659H9.061a2.25 2.25 0 01-1.591-.659L5 14.5m14 0V17a2 2 0 01-2 2H7a2 2 0 01-2-2v-2.5" />
          </svg>
        </div>

        <h1 className="text-2xl font-extrabold text-text-primary tracking-tight mb-3">
          Welcome to MindTrace
        </h1>

        <p className="text-text-secondary text-sm leading-relaxed mb-8 max-w-xs">
          A short daily check-in study for MBBS students. Takes about 2 minutes, 3 times a day.
        </p>

        <button
          type="button"
          onClick={() => navigate('/screening')}
          className="btn btn-primary w-full py-3.5 text-base font-semibold shadow-md shadow-primary/10"
        >
          Continue
        </button>
      </div>
    </div>
  );
}
