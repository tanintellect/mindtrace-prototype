import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useSimulatedClock } from '../../contexts/SimulatedClockContext';
import { getActiveParticipant, getAllParticipants } from '../../data/participantRepo';
import { deleteAllData } from '../../data/withdrawalRepo';
import { seedDemoParticipants } from '../../data/seedData';
import { getStudyDay, getCurrentWindow, getNextWindow, WINDOWS, formatWindowTime } from '../../utils/windowLogic';
import { format } from 'date-fns';

export default function DevPanel() {
  const navigate = useNavigate();
  const {
    simulatedNow,
    timeScale,
    setTimeScale,
    setManualOverride,
    clearManualOverride,
    resetClock,
    jumpToStudyDay
  } = useSimulatedClock();

  const [participant, setParticipant] = useState(null);
  const [participantsCount, setParticipantsCount] = useState(0);
  const [seedCount, setSeedCount] = useState(5);
  const [targetDay, setTargetDay] = useState(1);
  const [targetWindow, setTargetWindow] = useState('M');
  const [customHour, setCustomHour] = useState('08:00');
  const [scaleInput, setScaleInput] = useState(timeScale);
  const [message, setMessage] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    async function load() {
      const active = await getActiveParticipant();
      setParticipant(active);
      
      const all = await getAllParticipants();
      setParticipantsCount(all.length);
    }
    load();
    // Enable dev mode in localStorage so header remains active
    localStorage.setItem('mindtrace_devMode', 'true');
  }, [simulatedNow]);

  const handleScaleChange = (e) => {
    const scale = Number(e.target.value);
    setScaleInput(scale);
  };

  const applyScale = () => {
    setTimeScale(scaleInput);
    setMessage(`Time scale set to ${scaleInput}x`);
    setTimeout(() => setMessage(''), 3000);
  };

  const handleJump = async () => {
    let activeParticipant = participant;

    // If no participant enrolled yet, auto-create a quick random test participant
    if (!activeParticipant) {
      setMessage('No participant found — creating a quick test participant for time travel...');
      try {
        const code = await import('../../data/participantRepo').then(m => m.generateParticipantCode());
        const { v4: uuidv4 } = await import('uuid');
        const { scoreMEQ13, assignChronotypeGroup } = await import('../../utils/scoring');
        const { saveBaselineScores } = await import('../../data/baselineRepo');
        const { createParticipant } = await import('../../data/participantRepo');
        
        // Random MEQ total → group (MEQ-19 range: 16–86)
        const meqTotal = Math.floor(Math.random() * 71) + 16; // 16–86
        const { group, label } = assignChronotypeGroup(meqTotal);
        
        // Enrollment = simulated today minus 1 day so Day 1 is "today"
        const enrollDate = new Date(simulatedNow);
        enrollDate.setDate(enrollDate.getDate() - 1);
        
        await createParticipant({
          participantCode: code,
          uuidToken: uuidv4(),
          yearMbbs: 1,
          age: 21,
          gender: 'Prefer not to say',
          groupAssignment: group,
          enrollmentDate: enrollDate.toISOString(),
          consentTimestamp: new Date().toISOString(),
          baselineComplete: true,
          studyComplete: false,
          withdrawn: false,
        });

        await saveBaselineScores({
          participantCode: code,
          MEQ_total: meqTotal,
          chronotypeGroup: group,
          IUS12_total: 30,
          RRS10_total: 20,
          IPS3_total: 9,
          typicalWakeTime: group === 'A' ? '06:30' : group === 'B' ? '07:30' : '09:00',
          typicalSleepTime: group === 'A' ? '22:00' : group === 'B' ? '23:00' : '00:30',
          wakeTimeConflict: false,
        });

        localStorage.setItem('mindtrace_activeCode', code);
        const { getActiveParticipant } = await import('../../data/participantRepo');
        activeParticipant = await getActiveParticipant();
        setParticipant(activeParticipant);
        setMessage(`Auto-created test participant ${code} (Group ${group} — ${label}). Jumping now...`);
      } catch (err) {
        console.error(err);
        setMessage('Failed to auto-create test participant. Please seed one manually.');
        setTimeout(() => setMessage(''), 4000);
        return;
      }
    }

    let hour = 8;
    let minute = 0;
    const group = activeParticipant.groupAssignment || 'B';

    if (targetWindow === 'M') {
      hour = WINDOWS[group].M[0];
    } else if (targetWindow === 'A') {
      hour = WINDOWS[group].A[0];
    } else if (targetWindow === 'E') {
      hour = WINDOWS[group].E[0];
    } else if (targetWindow === 'between') {
      hour = WINDOWS[group].M[1] + 1;
    } else if (targetWindow === 'custom') {
      const [h, m] = customHour.split(':').map(Number);
      hour = h;
      minute = m;
    }

    jumpToStudyDay(activeParticipant.enrollmentDate, targetDay, hour, minute);
    setMessage(`⏩ Jumped to Study Day ${targetDay} at ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')} (Group ${group})`);
    setTimeout(() => setMessage(''), 5000);
  };

  const handleSeed = async () => {
    setMessage('Generating simulated participants and history...');
    try {
      const codes = await seedDemoParticipants(seedCount, simulatedNow);
      const all = await getAllParticipants();
      setParticipantsCount(all.length);
      
      // Auto-set the first active participant as active in localStorage
      let activeCode = localStorage.getItem('mindtrace_activeCode');
      if (!activeCode && codes.length > 0) {
        activeCode = codes[0];
        localStorage.setItem('mindtrace_activeCode', activeCode);
      }
      const active = await getActiveParticipant();
      if (active) {
        setParticipant(active);
      }
      
      setMessage(`Seeded ${codes.length} participants with 14-day history records! Active code is: ${active?.participantCode || codes[0]}`);
    } catch (err) {
      console.error(err);
      setMessage('Failed to seed participants.');
    }
    setTimeout(() => setMessage(''), 5000);
  };

  const handleReset = async () => {
    await deleteAllData();
    localStorage.clear();
    resetClock();
    setParticipant(null);
    setParticipantsCount(0);
    setConfirmReset(false);
    setMessage('Database wiped and settings reset.');
    setTimeout(() => setMessage(''), 4000);
  };

  const getActiveWindowStatus = () => {
    if (!participant) return 'No active participant';
    const group = participant.groupAssignment;
    if (!group || (group !== 'A' && group !== 'B' && group !== 'C')) {
      return 'No group assignment yet (Baseline incomplete)';
    }
    const win = getCurrentWindow(group, simulatedNow);
    if (!win) {
      const next = getNextWindow(group, simulatedNow);
      return `Closed (Next: ${next ? next.surveyType : '—'} at ${next ? formatWindowTime(next.openTime) : '—'})`;
    }
    return `OPEN (${win.surveyType} Window: ${formatWindowTime(win.openTime)} - ${formatWindowTime(win.closeTime)})`;
  };

  const getSimulatedStateReadout = () => {
    if (!participant) return `Simulated: ${format(simulatedNow, 'HH:mm')} — No Active Participant`;
    const day = getStudyDay(participant.enrollmentDate, simulatedNow);
    const timeStr = format(simulatedNow, 'HH:mm');
    const group = participant.groupAssignment;
    if (!group || (group !== 'A' && group !== 'B' && group !== 'C')) {
      return `Simulated: Day ${day}, ${timeStr} — No Group Assignment`;
    }
    const win = getCurrentWindow(group, simulatedNow);
    const statusText = win 
      ? `${win.surveyType === 'M' ? 'Morning' : win.surveyType === 'A' ? 'Afternoon' : 'Evening'} window OPEN` 
      : 'Windows CLOSED';
    return `Simulated: Day ${day}, ${timeStr} — Group ${group} — ${statusText}`;
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-6 font-sans">
      <div className="max-w-xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex justify-between items-center border-b border-slate-700 pb-4">
          <div>
            <h1 className="text-2xl font-bold text-amber-400">🛠 MindTrace Dev Mode</h1>
            <p className="text-xs text-slate-400">Simulation controls & database utilities</p>
          </div>
          <Link to="/" className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-700 transition">
            Back to App
          </Link>
        </div>

        {/* Banner state readout */}
        <div className="bg-amber-500/10 border border-amber-500/20 text-amber-300 font-mono text-xs py-2.5 px-3 rounded-xl text-center font-bold">
          {getSimulatedStateReadout()}
        </div>

        {/* Global Clock Display */}
        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-4 space-y-2">
          <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Simulated Clock</h2>
          <div className="text-lg font-mono font-bold text-amber-300">
            {format(simulatedNow, 'eeee, MMM d, yyyy HH:mm:ss')}
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs text-slate-300 pt-2 border-t border-slate-700">
            <div>
              Scale: <span className="font-mono font-semibold">{timeScale}x</span>
            </div>
            <div>
              Study Day: <span className="font-mono font-semibold">
                {participant ? getStudyDay(participant.enrollmentDate, simulatedNow) : 'N/A'}
              </span>
            </div>
            <div className="col-span-2">
              Window Status: <span className="font-semibold text-amber-200">{getActiveWindowStatus()}</span>
            </div>
          </div>
        </div>

        {message && (
          <div className="bg-emerald-950 border border-emerald-800 text-emerald-300 rounded-xl p-3 text-sm animate-scale-in text-center font-medium">
            {message}
          </div>
        )}

        {/* 1. Time Scale */}
        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-amber-400">1. Time Acceleration Scale</h3>
          <p className="text-xs text-slate-400">
            Speed up time relative to real life. Let study days pass in minutes.
          </p>
          
          <div className="space-y-2">
            <input
              type="range"
              min={1}
              max={1440}
              value={scaleInput}
              onChange={handleScaleChange}
              className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-amber-500"
            />
            <div className="flex justify-between text-xs font-mono text-slate-400">
              <span>Real Time (1x)</span>
              <span className="text-amber-400 font-bold">{scaleInput}x</span>
              <span>1 min = 1 day (1440x)</span>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => { setScaleInput(1); setTimeScale(1); }}
              className="flex-1 bg-slate-700 hover:bg-slate-650 text-slate-200 py-1.5 rounded-lg text-xs font-semibold"
            >
              1x
            </button>
            <button
              onClick={() => { setScaleInput(288); setTimeScale(288); }}
              className="flex-1 bg-slate-700 hover:bg-slate-650 text-slate-200 py-1.5 rounded-lg text-xs font-semibold"
            >
              288x (5m=1d)
            </button>
            <button
              onClick={() => { setScaleInput(1440); setTimeScale(1440); }}
              className="flex-1 bg-slate-700 hover:bg-slate-650 text-slate-200 py-1.5 rounded-lg text-xs font-semibold"
            >
              1440x (1m=1d)
            </button>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              onClick={applyScale}
              className="w-full bg-amber-500 hover:bg-amber-600 text-slate-900 py-2 rounded-xl text-sm font-bold transition"
            >
              Apply Current Scale ({scaleInput}x)
            </button>
            <button
              onClick={() => { resetClock(); setScaleInput(1); }}
              className="bg-slate-700 hover:bg-slate-600 text-slate-200 px-4 rounded-xl text-xs font-bold"
            >
              Reset Clock
            </button>
          </div>
        </div>

        {/* 2. Manual Time Travel */}
        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-amber-400">2. Time Travel</h3>
          <p className="text-xs text-slate-400">
            Jump the clock to any study day and window. If no participant is enrolled yet, pressing the button <span className="text-amber-300 font-semibold">auto-creates a random test participant</span> for you. If a participant is enrolled, it uses their profile.
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Study Day (0-16)</label>
              <select
                value={targetDay}
                onChange={(e) => setTargetDay(Number(e.target.value))}
                className="w-full bg-slate-700 border border-slate-600 text-white rounded-lg p-2 text-sm outline-none"
              >
                {Array.from({ length: 17 }, (_, i) => (
                  <option key={i} value={i}>Day {i}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Window Target</label>
              <select
                value={targetWindow}
                onChange={(e) => setTargetWindow(e.target.value)}
                className="w-full bg-slate-700 border border-slate-600 text-white rounded-lg p-2 text-sm outline-none"
              >
                <option value="M">Morning Window Open</option>
                <option value="A">Afternoon Window Open</option>
                <option value="E">Evening Window Open</option>
                <option value="between">Between Windows (Closed)</option>
                <option value="custom">Custom Time of Day</option>
              </select>
            </div>
          </div>

          {targetWindow === 'custom' && (
            <div className="animate-scale-in">
              <label className="block text-xs text-slate-400 mb-1">Custom Time (HH:MM)</label>
              <input
                type="time"
                value={customHour}
                onChange={(e) => setCustomHour(e.target.value)}
                className="w-full bg-slate-700 border border-slate-600 text-white rounded-lg p-2 text-sm outline-none text-center font-bold"
              />
            </div>
          )}

          <div className="flex gap-2">
            <button
              onClick={handleJump}
              className="flex-1 bg-amber-500 hover:bg-amber-600 text-slate-900 py-2.5 rounded-xl text-sm font-bold transition"
            >
              {participant ? 'Jump to Destination' : '⚡ Auto-Create & Jump'}
            </button>
            <button
              onClick={() => { clearManualOverride(); setMessage('Override cleared, scaled clock resumed.'); setTimeout(() => setMessage(''), 3000); }}
              className="bg-slate-750 border border-slate-700 hover:bg-slate-700 text-slate-300 px-4 rounded-xl text-xs font-bold"
            >
              Clear Override
            </button>
          </div>
        </div>

        {/* 3. Demo Data Seeder */}
        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-amber-400">3. Seed Demo Participants</h3>
          <p className="text-xs text-slate-400">
            Fills the local IndexedDB with mock participants and 14 days of compliance history logs to test the researcher dashboard and final reports immediately.
          </p>

          <div className="flex items-center gap-3">
            <div className="flex-1">
              <label className="block text-xs text-slate-400 mb-1">Count to Seed</label>
              <input
                type="number"
                min={1}
                max={50}
                value={seedCount}
                onChange={(e) => setSeedCount(Number(e.target.value))}
                className="w-full bg-slate-700 border border-slate-600 text-white rounded-lg p-2 text-sm outline-none text-center font-bold"
              />
            </div>
            <button
              onClick={handleSeed}
              className="flex-2 bg-purple-600 hover:bg-purple-700 text-white py-2 px-6 rounded-xl text-sm font-bold mt-5 transition"
            >
              Generate Demo Data
            </button>
          </div>
          <p className="text-[10px] text-slate-400">
            Currently in database: <strong className="text-purple-300 font-mono">{participantsCount}</strong> participant(s).
          </p>
        </div>

        {/* 4. Reset & Wipe */}
        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-rose-500">4. Danger Zone</h3>
          <p className="text-xs text-slate-400">
            Wipes all IndexedDB tables completely and resets active local session variables.
          </p>
          
          {!confirmReset ? (
            <button
              onClick={() => setConfirmReset(true)}
              className="w-full bg-rose-950 text-rose-300 border border-rose-900 hover:bg-rose-900 py-2 rounded-xl text-sm font-bold transition"
            >
              Reset All Data & Settings
            </button>
          ) : (
            <div className="border border-rose-800 bg-rose-950/50 p-4 rounded-xl space-y-3 text-center animate-scale-in">
              <p className="text-xs text-rose-200 font-bold">
                ⚠️ Are you absolutely sure? This will wipe the database.
              </p>
              <div className="flex gap-2">
                <button
                  onClick={handleReset}
                  className="flex-1 bg-rose-600 hover:bg-rose-700 text-white py-1.5 rounded-lg text-xs font-bold"
                >
                  Yes, Wipe Database
                </button>
                <button
                  onClick={() => setConfirmReset(false)}
                  className="flex-1 bg-slate-700 text-slate-300 py-1.5 rounded-lg text-xs font-bold"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Navigation Quick Links */}
        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-4 text-center">
          <h4 className="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-3">Quick Links</h4>
          <div className="flex flex-wrap justify-center gap-2 text-xs">
            <Link to="/" className="bg-slate-700 hover:bg-slate-650 px-3 py-1.5 rounded-lg text-slate-200 font-medium">Participant Portal</Link>
            <Link to="/screening" className="bg-slate-700 hover:bg-slate-650 px-3 py-1.5 rounded-lg text-slate-200 font-medium">Screening Page</Link>
            <Link to="/researcher" className="bg-slate-700 hover:bg-slate-650 px-3 py-1.5 rounded-lg text-slate-200 font-medium">Researcher Login</Link>
            <Link to="/researcher/dashboard" className="bg-slate-700 hover:bg-slate-650 px-3 py-1.5 rounded-lg text-slate-200 font-medium">Dashboard View</Link>
          </div>
        </div>

      </div>
    </div>
  );
}
