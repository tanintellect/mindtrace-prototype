import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

const PROTOTYPE_PASSWORD = 'mindtrace2024';

export default function ResearcherLogin() {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = (e) => {
    e.preventDefault();
    if (password === PROTOTYPE_PASSWORD) {
      localStorage.setItem('mindtrace_researcher_auth', 'true');
      navigate('/researcher/dashboard');
    } else {
      setError('Incorrect password. Please try again.');
      setPassword('');
    }
  };

  return (
    <div className="screen-container justify-center animate-fade-in">
      <div className="card text-center mb-6">
        <div className="text-4xl mb-2">📊</div>
        <h1 className="text-xl font-bold text-text-primary">Researcher Portal</h1>
        <p className="text-text-secondary text-xs mt-1">
          Access compliance tracking & study data summaries
        </p>
      </div>

      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-2">
            Enter Dashboard Password:
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setError('');
            }}
            placeholder="••••••••••••"
            className="input text-center"
            required
          />
          {error && <p className="text-danger text-xs mt-2">{error}</p>}
        </div>

        <button
          type="submit"
          className="btn btn-primary w-full py-3 font-semibold mt-2"
        >
          Sign In
        </button>

        <div className="flex justify-between items-center text-xs text-text-secondary pt-4 border-t border-border mt-4">
          <Link to="/" className="hover:underline">
            ← Participant Portal
          </Link>
          <Link to="/dev" className="hover:underline text-amber-600 font-medium">
            Dev Mode Panel 🛠
          </Link>
        </div>
      </form>

      <div className="mt-8 text-center text-[10px] text-text-secondary leading-relaxed bg-primary-light/50 rounded-xl p-3 border border-primary/10">
        <p className="font-semibold mb-1">🔐 Prototype Security notice:</p>
        <p>
          This dashboard runs locally with a hardcoded password. In a production environment, this dashboard would be secured behind multi-factor TOTP authentication, role-based backend permission controls, and TLS transit gates.
        </p>
      </div>
    </div>
  );
}
