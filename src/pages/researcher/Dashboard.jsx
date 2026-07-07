import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { getAllParticipants, updateParticipant } from '../../data/participantRepo';
import { getComplianceForParticipant, getCompliancePercentage, getComplianceBand } from '../../data/complianceRepo';
import { getAllEmaResponses } from '../../data/emaRepo';
import { getBaselineScores } from '../../data/baselineRepo';
import { getWithdrawalLog, logWithdrawal } from '../../data/withdrawalRepo';
import { getAllOverrides, logGroupOverride } from '../../data/groupOverrideRepo';
import { useSimulatedClock } from '../../contexts/SimulatedClockContext';
import { getStudyDay, WINDOWS } from '../../utils/windowLogic';
import { calculateCompliance } from '../../utils/compliance';
import { differenceInHours, parseISO, format } from 'date-fns';

export default function Dashboard() {
  const navigate = useNavigate();
  const { simulatedNow } = useSimulatedClock();
  
  // Authentication check
  useEffect(() => {
    const auth = localStorage.getItem('mindtrace_researcher_auth');
    if (!auth) {
      navigate('/researcher');
    }
  }, [navigate]);

  const [activeTab, setActiveTab] = useState('enrollment');
  const [participants, setParticipants] = useState([]);
  const [baselines, setBaselines] = useState({});
  const [complianceGrids, setComplianceGrids] = useState({});
  const [compliancePcts, setCompliancePcts] = useState({});
  const [lastSubmissions, setLastSubmissions] = useState({});
  const [missedCounts, setMissedCounts] = useState({});
  const [withdrawals, setWithdrawals] = useState([]);
  const [overrides, setOverrides] = useState([]);
  const [loading, setLoading] = useState(true);

  // Group override form state
  const [overrideTargetCode, setOverrideTargetCode] = useState('');
  const [overrideNewGroup, setOverrideNewGroup] = useState('A');
  const [overrideReason, setOverrideReason] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    const allParticipants = await getAllParticipants();
    setParticipants(allParticipants);

    const bMap = {};
    const gridMap = {};
    const pctMap = {};
    const lastSubMap = {};
    const missedMap = {};

    for (const p of allParticipants) {
      const code = p.participantCode;

      // Load baseline
      const bScores = await getBaselineScores(code);
      if (bScores) bMap[code] = bScores;

      // Load compliance percentage
      const pct = await getCompliancePercentage(code);
      pctMap[code] = pct;

      // Load compliance list to build grid and counts
      const logs = await getComplianceForParticipant(code);
      const grid = {};
      let missedCount = 0;
      
      logs.forEach(log => {
        if (!grid[log.studyDay]) grid[log.studyDay] = {};
        grid[log.studyDay][log.surveyType] = log.status;
        if (log.status === 'missed') {
          missedCount++;
        }
      });
      gridMap[code] = grid;
      missedMap[code] = missedCount;

      // Find last submission timestamp
      const resps = await getAllEmaResponses(code);
      const submitted = resps.filter(r => r.completed && r.submissionTime);
      if (submitted.length > 0) {
        const sorted = submitted.sort((a, b) => new Date(b.submissionTime) - new Date(a.submissionTime));
        lastSubMap[code] = sorted[0].submissionTime;
      } else {
        lastSubMap[code] = null;
      }
    }

    setBaselines(bMap);
    setComplianceGrids(gridMap);
    setCompliancePcts(pctMap);
    setLastSubmissions(lastSubMap);
    setMissedCounts(missedMap);

    const withdrawalLogList = await getWithdrawalLog();
    setWithdrawals(withdrawalLogList);

    const overrideLogList = await getAllOverrides();
    setOverrides(overrideLogList);

    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [simulatedNow, loadData]);

  const handleLogout = () => {
    localStorage.removeItem('mindtrace_researcher_auth');
    navigate('/researcher');
  };

  const triggerPIWithdrawal = async (code) => {
    if (confirm(`Are you sure you want to withdraw participant ${code}? This will purge all their data from the database.`)) {
      await logWithdrawal(code);
      await loadData();
      alert(`Participant ${code} withdrawn and data deleted.`);
    }
  };

  const handleOverrideSubmit = async (e) => {
    e.preventDefault();
    if (!overrideTargetCode || !overrideReason) {
      alert('Please fill out all fields.');
      return;
    }

    const targetPart = participants.find(p => p.participantCode === overrideTargetCode);
    if (!targetPart) return;

    await logGroupOverride({
      participantCode: overrideTargetCode,
      previousGroup: targetPart.groupAssignment,
      newGroup: overrideNewGroup,
      timestamp: simulatedNow.toISOString(),
      reason: overrideReason
    });

    setOverrideTargetCode('');
    setOverrideReason('');
    await loadData();
    alert('Group assignment overridden and logged.');
  };

  // 1. Enrollment Overview calculations
  const totalEnrolled = participants.length;
  const yearBreakdown = { 1: 0, 2: 0, 3: 0 };
  const groupBreakdown = { A: 0, B: 0, C: 0 };
  const statusBreakdown = { consented: 0, inEma: 0, completed: 0, withdrawn: 0 };

  participants.forEach(p => {
    if (p.yearMbbs && yearBreakdown[p.yearMbbs] !== undefined) {
      yearBreakdown[p.yearMbbs]++;
    }
    if (p.groupAssignment && groupBreakdown[p.groupAssignment] !== undefined) {
      groupBreakdown[p.groupAssignment]++;
    }

    if (p.withdrawn) statusBreakdown.withdrawn++;
    else if (p.studyComplete) statusBreakdown.completed++;
    else if (p.baselineComplete) statusBreakdown.inEma++;
    else statusBreakdown.consented++;
  });

  // 2. Sorting Compliance Table state
  const [sortField, setSortField] = useState('compliance');
  const [sortOrder, setSortOrder] = useState('desc');

  const getSortedParticipants = () => {
    const list = [...participants];
    list.sort((a, b) => {
      const codeA = a.participantCode;
      const codeB = b.participantCode;
      
      let valA = 0;
      let valB = 0;

      if (sortField === 'code') {
        valA = codeA;
        valB = codeB;
      } else if (sortField === 'group') {
        valA = a.groupAssignment || '';
        valB = b.groupAssignment || '';
      } else if (sortField === 'compliance') {
        valA = compliancePcts[codeA] || 0;
        valB = compliancePcts[codeB] || 0;
      } else if (sortField === 'missed') {
        valA = missedCounts[codeA] || 0;
        valB = missedCounts[codeB] || 0;
      }

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
    return list;
  };

  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const isParticipantAtRisk = (p) => {
    const code = p.participantCode;
    const day = getStudyDay(p.enrollmentDate, simulatedNow);
    const pct = compliancePcts[code] ?? 100;
    // Day 7 onward & compliance is 50-69% (at-risk)
    return day >= 7 && pct >= 50 && pct <= 69;
  };

  const isParticipantDanger = (p) => {
    const code = p.participantCode;
    const pct = compliancePcts[code] ?? 100;
    return pct < 50;
  };


  // 3. Heatmap Helpers
  const getCellClass = (code, day, type) => {
    const dayGrid = complianceGrids[code]?.[day];
    const status = dayGrid?.[type];

    if (!status) return 'bg-slate-200 border-slate-300 text-slate-400'; // Not reached/no record
    if (status === 'submitted') return 'bg-success/20 border-success/40 text-success font-semibold';
    if (status === 'disrupted') return 'bg-success/20 border-success/40 text-success font-semibold border-2 border-dashed';
    if (status === 'partial') return 'bg-warning/20 border-warning/40 text-warning font-semibold';
    if (status === 'missed') return 'bg-danger/20 border-danger/40 text-danger font-semibold';
    return 'bg-slate-200 border-slate-300';
  };

  const getHeatmapGridColor = (code, day) => {
    const dayGrid = complianceGrids[code]?.[day];
    if (!dayGrid) return 'bg-slate-100 border-slate-200';

    const subCount = Object.values(dayGrid).filter(s => s === 'submitted' || s === 'disrupted').length;
    const partCount = Object.values(dayGrid).filter(s => s === 'partial').length;
    const missedCount = Object.values(dayGrid).filter(s => s === 'missed').length;
    const totalCount = Object.keys(dayGrid).length;

    if (totalCount === 0) return 'bg-slate-150 border-slate-200'; // future day
    if (subCount === 3) return 'bg-success text-white border-success-dark';
    if (subCount > 0 || partCount > 0) return 'bg-warning/80 text-text-primary border-warning';
    return 'bg-danger text-white border-danger-dark';
  };

  // 4. Attrition calculation
  const getAttritionList = () => {
    return participants.filter(p => {
      if (p.withdrawn || p.studyComplete) return false;
      const lastTimeStr = lastSubmissions[p.participantCode];
      if (!lastTimeStr) {
        // If they enrolled over 48 hours ago but have never submitted
        const hoursEnrolled = differenceInHours(simulatedNow, parseISO(p.enrollmentDate));
        return hoursEnrolled >= 48;
      }
      const lastTime = parseISO(lastTimeStr);
      const hoursSinceLast = differenceInHours(simulatedNow, lastTime);
      return hoursSinceLast >= 48;
    });
  };

  const attritionList = getAttritionList();

  if (loading && participants.length === 0) {
    return (
      <div className="screen-container justify-center items-center">
        <p className="text-text-secondary animate-pulse-slow">Loading researcher dashboard...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-border pb-4 mb-6 gap-4">
        <div>
          <span className="text-[10px] text-text-secondary uppercase tracking-widest font-bold">Research Portal</span>
          <h1 className="text-2xl font-bold text-text-primary">PI Dashboard View</h1>
          <p className="text-[10px] text-warning font-semibold mt-0.5">
            ⚠️ Disclaimer: Prototype local view. aggregates on-device Dexie database entries only.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/dev" className="btn btn-outline py-1.5 px-3 text-xs">Dev Mode Panel 🛠</Link>
          <button onClick={handleLogout} className="btn btn-secondary py-1.5 px-3 text-xs bg-border text-text-primary hover:bg-border-dark">Logout</button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-border pb-px mb-6 overflow-x-auto no-scrollbar">
        {[
          { id: 'enrollment', label: '📊 Enrollment Overview' },
          { id: 'compliance', label: '📋 Compliance Table' },
          { id: 'heatmap', label: '🧮 Missing Data Heatmap' },
          { id: 'attrition', label: '📉 Attrition Tracker' },
          { id: 'overrides', label: '⚙️ Group Overrides' },
          { id: 'withdrawals', label: '🔴 Withdrawals' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`py-2.5 px-4 font-semibold text-xs rounded-t-xl border-t border-x border-transparent -mb-px transition-all ${
              activeTab === tab.id
                ? 'bg-surface border-border text-primary border-b-bg shadow-sm'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB CONTENT: 1. Enrollment Overview */}
      {activeTab === 'enrollment' && (
        <div className="space-y-6 animate-fade-in">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="card text-center bg-surface">
              <span className="text-xs text-text-secondary font-medium">Total Registered</span>
              <p className="text-3xl font-extrabold text-text-primary mt-1">{totalEnrolled}</p>
            </div>
            <div className="card text-center bg-surface border-success/30">
              <span className="text-xs text-success font-medium">Completed Study</span>
              <p className="text-3xl font-extrabold text-success mt-1">{statusBreakdown.completed}</p>
            </div>
            <div className="card text-center bg-surface border-warning/30">
              <span className="text-xs text-warning font-medium">In EMA Phase</span>
              <p className="text-3xl font-extrabold text-warning mt-1">{statusBreakdown.inEma}</p>
            </div>
            <div className="card text-center bg-surface border-danger/30">
              <span className="text-xs text-danger font-medium">Withdrawn Participants</span>
              <p className="text-3xl font-extrabold text-danger mt-1">{statusBreakdown.withdrawn}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="card">
              <h3 className="text-sm font-bold text-text-primary border-b border-border pb-2 mb-4">MBBS Class Enrollment</h3>
              <div className="space-y-3">
                {[1, 2, 3].map(yr => (
                  <div key={yr} className="flex justify-between items-center">
                    <span className="text-xs text-text-secondary">MBBS Year {yr}</span>
                    <span className="text-sm font-semibold text-text-primary bg-bg px-2.5 py-1 rounded-lg border border-border">
                      {yearBreakdown[yr]} students
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <h3 className="text-sm font-bold text-text-primary border-b border-border pb-2 mb-4">Chronotype Profile Split</h3>
              <div className="space-y-3">
                {[
                  { id: 'A', label: 'Group A (Early Bird)' },
                  { id: 'B', label: 'Group B (Middle Ground)' },
                  { id: 'C', label: 'Group C (Night Owl)' }
                ].map(grp => (
                  <div key={grp.id} className="flex justify-between items-center">
                    <span className="text-xs text-text-secondary">{grp.label}</span>
                    <span className="text-sm font-semibold text-text-primary bg-bg px-2.5 py-1 rounded-lg border border-border">
                      {groupBreakdown[grp.id]} students
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: 2. Compliance Table */}
      {activeTab === 'compliance' && (
        <div className="card overflow-x-auto animate-fade-in">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-border text-xs text-text-secondary font-bold select-none">
                <th className="pb-3 cursor-pointer hover:text-text-primary" onClick={() => handleSort('code')}>
                  Participant Code {sortField === 'code' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
                </th>
                <th className="pb-3 cursor-pointer hover:text-text-primary" onClick={() => handleSort('group')}>
                  Assigned Group {sortField === 'group' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
                </th>
                <th className="pb-3 cursor-pointer hover:text-text-primary" onClick={() => handleSort('compliance')}>
                  Compliance % {sortField === 'compliance' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
                </th>
                <th className="pb-3 cursor-pointer hover:text-text-primary" onClick={() => handleSort('missed')}>
                  Missed count {sortField === 'missed' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
                </th>
                <th className="pb-3">Last Submission</th>
                <th className="pb-3 text-center">Alert Flag</th>
                <th className="pb-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {getSortedParticipants().map(p => {
                const code = p.participantCode;
                const pct = compliancePcts[code] ?? 0;
                const atRisk = isParticipantAtRisk(p);
                const danger = isParticipantDanger(p);
                const lastSub = lastSubmissions[code]
                  ? format(parseISO(lastSubmissions[code]), 'MM/dd HH:mm')
                  : 'Never';

                return (
                  <tr key={code} className="border-b border-border/50 text-xs text-text-primary hover:bg-bg/40">
                    <td className="py-3 font-mono font-bold flex items-center">
                      {code}
                      {p.conflictFlag && (
                        <span className="ml-1.5 bg-amber-100 text-amber-800 border border-amber-200 rounded px-1.5 py-0.5 text-[8px] font-bold font-sans uppercase">
                          ⚠️ Conflict
                        </span>
                      )}
                    </td>
                    <td className="py-3">Group {p.groupAssignment || 'None'}</td>
                    <td className="py-3 font-semibold">
                      {pct}%
                      {pct < 50 && (
                        <span className="block text-[8px] text-danger font-medium font-sans">
                          (Excluded from primary analysis)
                        </span>
                      )}
                    </td>
                    <td className="py-3 text-text-secondary">{missedCounts[code] ?? 0}</td>
                    <td className="py-3 text-text-secondary font-mono">{lastSub}</td>
                    <td className="py-3 text-center">
                      {danger ? (
                        <span className="bg-danger/10 text-danger border border-danger/20 rounded px-2 py-0.5 font-bold uppercase tracking-wider text-[10px]">
                          Insufficient
                        </span>
                      ) : atRisk ? (
                        <span className="bg-warning/10 text-warning border border-warning/20 rounded px-2 py-0.5 font-bold uppercase tracking-wider text-[10px]">
                          At Risk
                        </span>
                      ) : pct >= 70 && pct <= 89 ? (
                        <span className="bg-success/5 text-success/80 border border-success/15 rounded px-2 py-0.5 font-bold uppercase tracking-wider text-[10px]">
                          Good
                        </span>
                      ) : (
                        <span className="bg-success/10 text-success border border-success/20 rounded px-2 py-0.5 font-bold uppercase tracking-wider text-[10px]">
                          Full
                        </span>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex justify-end gap-3 items-center">
                        {/* Open a WhatsApp reminder in web/desktop link */}
                        <a
                          href={`https://wa.me/?text=Hi%20there,%20this%20is%20a%20reminder%20to%20complete%20your%20MindTrace%20EMA%20survey.%20Thank%20you!`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-primary hover:underline font-bold text-xs"
                        >
                          💬 WhatsApp
                        </a>
                        <button
                          onClick={() => triggerPIWithdrawal(code)}
                          className="text-danger hover:underline font-bold text-xs bg-transparent border-none p-0 cursor-pointer"
                        >
                          🔴 Withdraw
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {participants.length === 0 && (
                <tr>
                  <td colSpan="7" className="text-center py-6 text-text-secondary">
                    No participants currently enrolled.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB CONTENT: 3. Missing Data Heatmap */}
      {activeTab === 'heatmap' && (
        <div className="card overflow-x-auto space-y-4 animate-fade-in">
          <div className="flex justify-between items-center border-b border-border pb-3 mb-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary">Daily Submission Status (Grid)</h3>
            <div className="flex items-center gap-3 text-[10px]">
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-success rounded"></span> 3/3 Done</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-warning rounded"></span> 1-2 Done</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-danger rounded"></span> Missed All</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-slate-100 rounded"></span> Unreached</span>
            </div>
          </div>

          <div className="space-y-4 min-w-[700px] pb-4">
            {participants.map(p => {
              const code = p.participantCode;
              return (
                <div key={code} className="flex items-center gap-4 border-b border-border/20 pb-2">
                  <div className="w-20 font-mono font-bold text-xs">{code}</div>
                  <div className="flex-1 flex gap-1 justify-between">
                    {Array.from({ length: 14 }, (_, i) => {
                      const day = i + 1;
                      const gridColor = getHeatmapGridColor(code, day);
                      return (
                        <div
                          key={day}
                          className={`flex-1 text-center py-1.5 rounded-lg border text-[10px] font-bold ${gridColor}`}
                          title={`Day ${day}`}
                        >
                          D{day}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
            {participants.length === 0 && (
              <p className="text-center text-text-secondary text-sm py-4">No participants loaded.</p>
            )}
          </div>
        </div>
      )}

      {/* TAB CONTENT: 4. Attrition Tracker */}
      {activeTab === 'attrition' && (
        <div className="card space-y-4 animate-fade-in">
          <div className="border-b border-border pb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary">Participants Inactive for 48+ Hours</h3>
            <p className="text-[10px] text-text-secondary mt-1">
              Cross-checked against baseline IPS-3 (Impulsive Procrastination Scale) for attrition vulnerability context.
            </p>
          </div>

          <div className="space-y-4">
            {attritionList.map(p => {
              const code = p.participantCode;
              const ips3 = baselines[code]?.IPS3_total ?? 'N/A';
              const lastSub = lastSubmissions[code]
                ? format(parseISO(lastSubmissions[code]), 'eeee, MMM d, HH:mm')
                : 'Never submitted (baseline completed only)';

              return (
                <div key={code} className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-text-primary text-sm">{code}</span>
                      <span className="bg-rose-100 text-rose-800 text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase">
                        Inactive
                      </span>
                    </div>
                    <p className="text-xs text-text-secondary mt-1">
                      <strong>Last active:</strong> {lastSub}
                    </p>
                  </div>
                  <div className="flex gap-4 items-center">
                    <div className="text-right">
                      <span className="text-[10px] text-text-secondary block font-medium">Baseline IPS-3 Score</span>
                      <span className="text-sm font-bold text-text-primary">{ips3} <span className="text-xs font-normal text-text-secondary">/ 15</span></span>
                    </div>
                    <a
                      href={`https://wa.me/?text=Hello!%20Just%20checking%20in%20to%20see%2520if%2520you%2520are%2520doing%2520alright%2520with%2520the%2520MindTrace%2520EMA%2520surveys.`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-outline py-1 px-3 text-xs whitespace-nowrap hover:bg-rose-100 hover:text-rose-800"
                    >
                      💬 Message
                    </a>
                  </div>
                </div>
              );
            })}
            {attritionList.length === 0 && (
              <p className="text-center py-6 text-text-secondary text-xs">
                🎉 No participants are currently inactive beyond 48 hours.
              </p>
            )}
          </div>
        </div>
      )}

      {/* TAB CONTENT: 5. Group Overrides */}
      {activeTab === 'overrides' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fade-in">
          
          {/* Overrides form */}
          <div className="card md:col-span-1 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary border-b border-border pb-2">Override Assignment</h3>
            <form onSubmit={handleOverrideSubmit} className="space-y-4">
              <div>
                <label className="block text-xs text-text-secondary mb-1">Select Participant</label>
                <select
                  value={overrideTargetCode}
                  onChange={(e) => setOverrideTargetCode(e.target.value)}
                  className="w-full bg-surface border-2 border-border text-text-primary rounded-lg p-2 text-xs outline-none"
                  required
                >
                  <option value="">Choose Code...</option>
                  {participants.map(p => (
                    <option key={p.participantCode} value={p.participantCode}>
                      {p.participantCode} ({p.groupAssignment || 'No Group'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-text-secondary mb-1">New Target Group</label>
                <div className="flex gap-2">
                  {['A', 'B', 'C'].map(g => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setOverrideNewGroup(g)}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-lg border transition-all ${
                        overrideNewGroup === g
                          ? 'bg-primary text-white border-primary shadow-sm'
                          : 'bg-surface text-text-primary border-border hover:bg-bg'
                      }`}
                    >
                      Group {g}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-text-secondary mb-1">Reason for override</label>
                <textarea
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  placeholder="e.g. Schedule misalignment reported by student"
                  className="input text-xs"
                  rows={3}
                  required
                />
              </div>

              <button type="submit" className="btn btn-primary w-full text-xs font-semibold py-2">
                Apply Group Override
              </button>
            </form>
          </div>

          {/* Override Logs */}
          <div className="card md:col-span-2 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary border-b border-border pb-2">Override Log History</h3>
            <div className="space-y-3 overflow-y-auto max-h-[350px] pr-1">
              {overrides.map(ov => (
                <div key={ov.id} className="p-3 bg-bg border border-border rounded-xl text-xs space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="font-mono font-bold text-text-primary">{ov.participantCode}</span>
                    <span className="text-[10px] text-text-secondary font-mono">
                      {format(parseISO(ov.timestamp), 'MM/dd HH:mm')}
                    </span>
                  </div>
                  <p className="text-[11px] text-text-primary">
                    Changed group: <span className="font-bold text-danger">{ov.previousGroup}</span> → <span className="font-bold text-success">{ov.newGroup}</span>
                  </p>
                  <p className="text-[10px] text-text-secondary bg-surface p-2 rounded border border-border/40 italic">
                    Reason: "{ov.reason}"
                  </p>
                </div>
              ))}
              {overrides.length === 0 && (
                <p className="text-center text-text-secondary text-xs py-6">No group overrides have been logged.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: 6. Withdrawals */}
      {activeTab === 'withdrawals' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fade-in">
          
          {/* Active Participants with manual delete */}
          <div className="card md:col-span-2 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary border-b border-border pb-2">Active Participants</h3>
            <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
              {participants.map(p => (
                <div key={p.participantCode} className="p-3 bg-bg border border-border rounded-xl flex justify-between items-center text-xs">
                  <div>
                    <span className="font-mono font-bold text-text-primary">{p.participantCode}</span>
                    <span className="text-text-secondary text-[10px] ml-2">Enrolled: {format(parseISO(p.enrollmentDate), 'yyyy-MM-dd')}</span>
                  </div>
                  <button
                    onClick={() => triggerPIWithdrawal(p.participantCode)}
                    className="btn btn-danger py-1 px-3 text-[10px] text-white"
                  >
                    Force Purge Data
                  </button>
                </div>
              ))}
              {participants.length === 0 && (
                <p className="text-center py-6 text-text-secondary text-xs">No active participants found.</p>
              )}
            </div>
          </div>

          {/* Withdrawal Logs */}
          <div className="card md:col-span-1 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary border-b border-border pb-2">Withdrawal Purge Log</h3>
            <p className="text-[10px] text-text-secondary leading-relaxed">
              Below are the records of participants who withdrew from the study. All other data has been completely erased.
            </p>
            <div className="space-y-2 max-h-[300px] overflow-y-auto">
              {withdrawals.map(wl => (
                <div key={wl.id} className="p-2.5 bg-rose-50 border border-rose-100 rounded-xl text-[10px] space-y-1">
                  <div className="flex justify-between">
                    <span className="font-mono font-bold text-rose-800">{wl.participantCode}</span>
                    <span className="font-mono text-text-secondary">
                      {format(parseISO(wl.withdrawalTimestamp), 'MM/dd HH:mm')}
                    </span>
                  </div>
                  <p className="text-rose-700 text-[9px] font-semibold">
                    ✓ Data Deletion Verified
                  </p>
                </div>
              ))}
              {withdrawals.length === 0 && (
                <p className="text-center py-6 text-text-secondary text-xs">No withdrawals logged yet.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
