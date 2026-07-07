import React from 'react';

export default function ResourcesScreen({ onComplete }) {
  return (
    <div className="screen-container justify-center animate-fade-in text-center">
      <div className="card mb-6">
        <div className="text-4xl mb-3">🌱</div>
        <h1 className="text-xl font-bold text-text-primary mb-3">
          Wellness Resources
        </h1>
        <p className="text-text-secondary text-sm leading-relaxed mb-4">
          For anyone who found this study and its observations thought-provoking, here is a list of mental health and academic support resources you can explore:
        </p>

        <div className="space-y-4 text-left border-t border-border pt-4">
          <div className="bg-bg p-3 rounded-xl border border-border">
            <span className="text-xs font-bold text-primary block">Student Wellness Center</span>
            <span className="text-xs text-text-secondary">Reach out to your college counselor or medical student wellness team.</span>
          </div>

          <div className="bg-bg p-3 rounded-xl border border-border">
            <span className="text-xs font-bold text-primary block">Vandrevala Foundation Helpline</span>
            <span className="text-xs text-text-secondary">Free, 24/7 mental health counseling support.</span>
            <span className="text-xs font-semibold text-text-primary block mt-1">📞 9999 666 555 / 1860 266 2345</span>
          </div>

          <div className="bg-bg p-3 rounded-xl border border-border">
            <span className="text-xs font-bold text-primary block">iCall (TISS Helpline)</span>
            <span className="text-xs text-text-secondary">Professional email & telephone counseling service.</span>
            <span className="text-xs font-semibold text-text-primary block mt-1">📞 9152 987 821 / email: icall@tiss.edu</span>
          </div>
        </div>

        <p className="text-[10px] text-text-secondary italic mt-4 leading-relaxed">
          Needing support or wanting to reflect is normal and healthy. These services are confidential and free.
        </p>
      </div>

      <button
        onClick={onComplete}
        className="btn btn-primary w-full py-3 text-lg font-bold"
      >
        Finish Study & Return
      </button>
    </div>
  );
}
