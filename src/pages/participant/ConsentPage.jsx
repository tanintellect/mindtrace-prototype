import React, { useState, useRef, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';

import { useSimulatedClock } from '../../contexts/SimulatedClockContext';
import { createParticipant, generateParticipantCode } from '../../data/participantRepo';
import { v4 as uuidv4 } from 'uuid';

/* ─── Consent Sections ─── */
const CONSENT_SECTIONS = [
  {
    title: '1. Study Overview',
    body: `You are invited to participate in a research study conducted as part of an academic project examining everyday experiences of medical students. Over approximately 15 study days, you will receive brief daily prompts (Ecological Momentary Assessments) asking about your academic activities, thoughts, and emotions at various times throughout the day.

The study uses a technique called Experience Sampling, which captures your experiences in real-time rather than relying on retrospective recall. This gives us a much more accurate picture of student life.

Important: The full aims and hypotheses of this study will be disclosed to you on Day 15 during a debriefing session. This partial disclosure is an intentional part of the study design (explained below) and does not involve any deception.`,
  },
  {
    title: '2. Partial Disclosure',
    body: `This study employs a "partial disclosure" design, which means that some details about the specific hypotheses being tested are not revealed upfront. This is a widely accepted practice in psychological and behavioural research, used specifically to reduce response bias — that is, the tendency to change one's natural behaviour or answers when one knows exactly what the researchers are looking for.

Please note the following:
• Nothing false is being stated to you at any point.
• You will not be asked to do anything harmful, distressing, or outside the scope of completing brief daily surveys.
• The full aims, hypotheses, and rationale will be explained to you during the Day 15 debrief.
• After debriefing, you will have 48 hours to decide whether you still wish your data to be included.`,
  },
  {
    title: '3. Reminders',
    body: `During the study, you will receive reminders to complete your daily assessments. In this prototype version of the application, all reminders are simulated as in-app notifications only. No messages will be sent to your real phone number, WhatsApp, or any other external messaging service.

In a full deployment, reminders would be delivered via WhatsApp or SMS at the scheduled assessment times. For now, please treat in-app notification banners as your cue to complete the current assessment.`,
  },
  {
    title: '4. Pseudonymisation',
    body: `To protect your privacy, your data will be identified by a unique participant code (e.g., RUM-4821) rather than your name. This code is generated automatically when you enrol and is the only identifier attached to your survey responses, baseline scores, and study records.

Your name, phone number, and other directly identifying details are never stored alongside your research data. The participant code allows the research team to link your responses across study days without being able to identify you personally.`,
  },
  {
    title: '5. Right to Withdraw',
    body: `Participation in this study is entirely voluntary. You have the right to withdraw at any time during the study, for any reason, without needing to provide an explanation.

If you choose to withdraw:
• You may do so through the app's settings menu.
• Your data collected up to the point of withdrawal may still be used in analyses unless you specifically request its deletion.
• After the Day 15 debriefing, you will have a 48-hour window to decide whether your data should be retained or deleted.
• Withdrawing will not result in any penalty or adverse consequences.`,
  },
  {
    title: '6. Data Retention',
    body: `In this prototype version, all study data — including your survey responses, baseline questionnaire scores, and participant record — is stored locally on this device only, using the browser's built-in IndexedDB storage.

No data is transmitted to any external server, cloud service, or third-party platform. Data persists on this device until the browser storage is cleared or the application data is explicitly deleted.

In a full research deployment, data would be stored on secure, encrypted servers managed by the research institution, in compliance with applicable data protection regulations.`,
  },
  {
    title: '7. Data Sharing',
    body: `Your data will not be shared with any third parties, commercial entities, or external organisations. Access to the pseudonymised research data is restricted to the principal investigator and authorised members of the research team.

Any published results, reports, or presentations arising from this study will use aggregated, anonymised data only. No individual participant will be identifiable in any published output.`,
  },
];

export default function ConsentPage() {
  const navigate = useNavigate();
  const { getSimulatedNow } = useSimulatedClock();

  const scrollRef = useRef(null);
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  /* ── Scroll detection ── */
  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 20) {
      setHasScrolledToBottom(true);
    }
  }, []);

  /* ── Download consent summary ── */
  const handleDownload = useCallback(() => {
    const lines = CONSENT_SECTIONS.map(
      (s) => `${s.title}\n${'─'.repeat(s.title.length)}\n${s.body}`
    ).join('\n\n');

    const text = `MindTrace — Informed Consent Summary\n${'═'.repeat(38)}\n\n${lines}\n\n---\nGenerated on ${new Date().toLocaleString()}\n`;
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'MindTrace_Consent_Summary.txt';
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  /* ── Submit consent ── */
  const handleContinue = async () => {
    if (submitting) return;
    setSubmitting(true);

    try {
      const code = await generateParticipantCode();
      await createParticipant({
        participantCode: code,
        uuidToken: uuidv4(),
        yearMbbs: null,
        age: null,
        gender: null,
        groupAssignment: null,
        enrollmentDate: getSimulatedNow().toISOString(),
        consentTimestamp: getSimulatedNow().toISOString(),
        baselineComplete: false,
        studyComplete: false,
        withdrawn: false,
      });

      localStorage.setItem('mindtrace_activeCode', code);
      navigate('/baseline/demographics');
    } catch (err) {
      console.error('Failed to create participant:', err);
      setSubmitting(false);
    }
  };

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
        <div className="flex items-center justify-center gap-2 mb-2">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">
            Informed Consent
          </h1>
        </div>
        <p className="text-text-secondary text-sm leading-relaxed max-w-xs mx-auto">
          Please read the following information carefully before deciding to participate.
        </p>
      </header>

      {/* Scroll hint */}
      {!hasScrolledToBottom && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-accent-morning/15 text-text-primary text-xs font-medium mb-3 animate-fade-in">
          <svg className="w-4 h-4 text-accent-morning shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 14l-7 7m0 0l-7-7m7 7V3" />
          </svg>
          Scroll to the bottom to enable the consent checkbox
        </div>
      )}

      {/* Scrollable consent text container */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="card flex-1 overflow-y-auto mb-4"
        style={{ maxHeight: '45vh' }}
      >
        {CONSENT_SECTIONS.map((section, idx) => (
          <div key={idx} className={idx > 0 ? 'mt-6' : ''}>
            <h3 className="text-sm font-bold text-primary mb-2">
              {section.title}
            </h3>
            <p className="text-sm text-text-secondary leading-relaxed whitespace-pre-line">
              {section.body}
            </p>
          </div>
        ))}
      </div>

      {/* Download button */}
      <button
        type="button"
        className="btn btn-outline w-full mb-4 text-sm"
        onClick={handleDownload}
      >
        <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V3" />
        </svg>
        Download consent summary
      </button>

      {/* Checkbox */}
      <label
        className={`checkbox-wrapper rounded-xl border-2 transition-all mb-4 ${
          hasScrolledToBottom
            ? 'border-primary/20 cursor-pointer'
            : 'border-border opacity-50 cursor-not-allowed'
        }`}
      >
        <input
          type="checkbox"
          checked={agreed}
          disabled={!hasScrolledToBottom}
          onChange={(e) => setAgreed(e.target.checked)}
        />
        <span className="text-sm text-text-primary leading-relaxed">
          I have read and understood the above information and voluntarily agree
          to participate.
        </span>
      </label>

      {/* Continue button */}
      <div className="pb-8">
        <button
          type="button"
          disabled={!agreed || submitting}
          className="btn btn-primary w-full text-base"
          onClick={handleContinue}
        >
          {submitting ? (
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Creating account…
            </span>
          ) : (
            'Continue'
          )}
        </button>
      </div>
    </div>
  );
}
