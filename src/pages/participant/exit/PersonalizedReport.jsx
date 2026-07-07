import React, { useEffect, useState } from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  Legend
} from 'recharts';
import { getAllEmaResponses } from '../../../data/emaRepo';
import { getComplianceForParticipant, getCompliancePercentage } from '../../../data/complianceRepo';
import { getBaselineScores } from '../../../data/baselineRepo';
import { calculateCompliance, getComplianceColorClass } from '../../../utils/compliance';
import { WINDOWS } from '../../../utils/windowLogic';

export default function PersonalizedReport({ participantCode, onComplete }) {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalCompleted: 0,
    compliancePct: 0,
    complianceBand: null,
    disruptedDaysCount: 0,
    chronotype: { group: '', label: '', description: '' },
    ruminationData: [],
    procrastinationData: [],
    highLowComparison: [],
    sleepWakeStats: { avgWake: '', avgSleep: '', variability: '' },
    socialMediaStats: { avgUse: 0, avgRum: 0 }
  });

  useEffect(() => {
    async function loadData() {
      // 1. Get baseline & participant info
      const baseline = await getBaselineScores(participantCode);
      const emaResponses = await getAllEmaResponses(participantCode);
      const compliancePct = await getCompliancePercentage(participantCode);
      const complianceBand = calculateCompliance(
        emaResponses.filter(r => r.completed).length,
        42
      );

      // Chronotype explanations
      const groupExplanations = {
        A: {
          label: '☀️ Early Bird',
          description: "Your surveys arrived early morning, afternoon, and evening. Your biological clock naturally aligns with early hours."
        },
        B: {
          label: '⚖️ Middle Ground',
          description: "Your surveys arrived mid-morning, mid-afternoon, and evening. You possess a flexible daily sleep-wake cycle."
        },
        C: {
          label: '🌙 Night Owl',
          description: "Your surveys arrived late morning, late afternoon, and late evening. Your natural circadian rhythm runs later."
        }
      };

      const group = baseline?.chronotypeGroup || 'B';
      const chronotype = {
        group,
        label: groupExplanations[group]?.label || 'Middle Ground',
        description: groupExplanations[group]?.description || ''
      };

      // 2. Filter responses
      const morningResps = emaResponses.filter(r => r.surveyType === 'M' && r.completed);
      const afternoonResps = emaResponses.filter(r => r.surveyType === 'A' && r.completed);
      const eveningResps = emaResponses.filter(r => r.surveyType === 'E' && r.completed);
      const completedEveningResps = eveningResps.filter(r => r.itemValues?.evening_rum_daily != null);

      const totalCompleted = emaResponses.filter(r => r.completed).length;
      const disruptedDaysCount = emaResponses.filter(r => r.disruptedFlag).length;

      // 3. Rumination and Procrastination daily tracking (Days 1–14)
      const dailyMap = {};
      for (let day = 1; day <= 14; day++) {
        dailyMap[day] = { day: `Day ${day}`, rumination: null, procrastination: null };
      }

      completedEveningResps.forEach(r => {
        if (dailyMap[r.studyDay]) {
          dailyMap[r.studyDay].rumination = r.itemValues.evening_rum_daily;
          dailyMap[r.studyDay].procrastination = r.itemValues.evening_proc_daily;
        }
      });

      const ruminationData = Object.values(dailyMap).filter(d => d.rumination !== null);
      const procrastinationData = Object.values(dailyMap).filter(d => d.procrastination !== null);

      // 4. Procrastination Split (High vs. Low Rumination Days)
      let highLowComparison = [];
      if (completedEveningResps.length > 0) {
        const rums = completedEveningResps.map(r => r.itemValues.evening_rum_daily).sort((a, b) => a - b);
        const midIndex = Math.floor(rums.length / 2);
        const medianRum = rums.length % 2 !== 0 ? rums[midIndex] : (rums[midIndex - 1] + rums[midIndex]) / 2;

        const highRumDays = completedEveningResps.filter(r => r.itemValues.evening_rum_daily > medianRum);
        const lowRumDays = completedEveningResps.filter(r => r.itemValues.evening_rum_daily <= medianRum);

        const avgProcHigh = highRumDays.length > 0
          ? highRumDays.reduce((sum, r) => sum + r.itemValues.evening_proc_daily, 0) / highRumDays.length
          : 0;

        const avgProcLow = lowRumDays.length > 0
          ? lowRumDays.reduce((sum, r) => sum + r.itemValues.evening_proc_daily, 0) / lowRumDays.length
          : 0;

        highLowComparison = [
          { name: 'Low Rumination Days', averageProcrastination: parseFloat(avgProcLow.toFixed(1)) },
          { name: 'High Rumination Days', averageProcrastination: parseFloat(avgProcHigh.toFixed(1)) }
        ];
      }

      // 5. Sleep & Wake times calculations
      const timeToMinutes = (timeStr) => {
        if (!timeStr) return null;
        const [h, m] = timeStr.split(':').map(Number);
        return h * 60 + m;
      };

      const minutesToTimeStr = (totalMins) => {
        const h = Math.floor((totalMins % 1440) / 60);
        const m = Math.floor(totalMins % 60);
        const period = h >= 12 ? 'PM' : 'AM';
        const formattedHour = h % 12 === 0 ? 12 : h % 12;
        return `${formattedHour}:${String(m).padStart(2, '0')} ${period}`;
      };

      // Wake Times
      const wakeMins = morningResps
        .map(r => timeToMinutes(r.itemValues.morning_waketime))
        .filter(m => m !== null);

      let avgWake = 'No data';
      let variability = 'No data';
      if (wakeMins.length > 0) {
        const sumWake = wakeMins.reduce((s, m) => s + m, 0);
        const meanWake = sumWake / wakeMins.length;
        avgWake = minutesToTimeStr(meanWake);

        // Compute StdDev in minutes
        const variance = wakeMins.reduce((s, m) => s + Math.pow(m - meanWake, 2), 0) / wakeMins.length;
        const sd = Math.sqrt(variance);
        if (sd < 30) variability = 'Consistent (varied less than 30 mins)';
        else if (sd <= 90) variability = 'Somewhat variable (varied 30-90 mins)';
        else variability = 'Highly variable (varied more than 90 mins)';
      }

      // Sleep Times (Evening)
      const sleepMins = eveningResps
        .map(r => {
          let m = timeToMinutes(r.itemValues.evening_sleeptime);
          if (m === null) return null;
          // If slept after midnight but before 5am, treat it as continuation of evening (add 24h)
          if (m < 5 * 60) m += 1440;
          return m;
        })
        .filter(m => m !== null);

      let avgSleep = 'No data';
      if (sleepMins.length > 0) {
        const sumSleep = sleepMins.reduce((s, m) => s + m, 0);
        const meanSleep = sumSleep / sleepMins.length;
        avgSleep = minutesToTimeStr(meanSleep);
      }

      // 6. Social Media average usage and rumination comparison
      const smUses = afternoonResps.map(r => r.itemValues.afternoon_SMuse).filter(v => v != null);
      const smRums = afternoonResps.map(r => r.itemValues.afternoon_SMR).filter(v => v != null);

      const avgSMUse = smUses.length > 0 ? smUses.reduce((s, v) => s + v, 0) / smUses.length : 0;
      const avgSMR = smRums.length > 0 ? smRums.reduce((s, v) => s + v, 0) / smRums.length : 0;

      setStats({
        totalCompleted,
        compliancePct,
        complianceBand,
        disruptedDaysCount,
        chronotype,
        ruminationData,
        procrastinationData,
        highLowComparison,
        sleepWakeStats: { avgWake, avgSleep, variability },
        socialMediaStats: { avgUse: parseFloat(avgSMUse.toFixed(1)), avgRum: parseFloat(avgSMR.toFixed(1)) }
      });
      setLoading(false);
    }
    loadData();
  }, [participantCode]);

  if (loading) {
    return (
      <div className="screen-container justify-center items-center">
        <p className="text-text-secondary animate-pulse-slow">Analyzing study data...</p>
      </div>
    );
  }

  // Auto generated insights
  const peakRumDay = stats.ruminationData.reduce(
    (max, d) => (d.rumination > (max.rumination || 0) ? d : max),
    {}
  );
  const minRumDay = stats.ruminationData.reduce(
    (min, d) => (d.rumination < (min.rumination || 99) ? d : min),
    {}
  );

  const getRuminationSummarySentence = () => {
    if (stats.ruminationData.length < 2) return "Not enough data to calculate a pattern yet.";
    if (peakRumDay.rumination === minRumDay.rumination) {
      return "Your daily rumination levels remained completely stable during this study.";
    }
    return `Your rumination was highest on ${peakRumDay.day} (${peakRumDay.rumination}/7) and lowest on ${minRumDay.day} (${minRumDay.rumination}/7).`;
  };

  const getProcrastinationSummarySentence = () => {
    if (stats.highLowComparison.length < 2) return "Not enough completed evening sessions to draw correlation.";
    const lowVal = stats.highLowComparison[0].averageProcrastination;
    const highVal = stats.highLowComparison[1].averageProcrastination;
    const diff = highVal - lowVal;

    if (Math.abs(diff) < 0.5) {
      return "Your academic procrastination was relatively similar on high and low rumination days.";
    } else if (diff > 0) {
      return `Procrastination was higher on days with higher negative dwelling (+${diff.toFixed(1)} points).`;
    } else {
      return `Procrastination was lower on days with higher negative dwelling (${diff.toFixed(1)} points).`;
    }
  };

  return (
    <div className="screen-container pb-8 animate-fade-in no-scrollbar overflow-y-auto">
      <div className="border-b border-border pb-4 mb-6">
        <span className="text-[10px] uppercase tracking-widest font-bold text-text-secondary">
          Final Results
        </span>
        <h1 className="text-2xl font-bold text-text-primary">Personalized Report</h1>
        <p className="text-text-secondary text-xs mt-1">
          Self-referential analysis for code: <strong className="font-mono">{participantCode}</strong>
        </p>
      </div>

      {/* SECTION 1: Study Summary */}
      <div className="card mb-6">
        <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary mb-3">
          1. Study Completion Summary
        </h2>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="bg-bg p-3 rounded-2xl border border-border">
            <span className="text-[10px] text-text-secondary font-medium uppercase">Completed</span>
            <p className="text-xl font-bold text-text-primary mt-1">
              {stats.totalCompleted} <span className="text-xs font-normal text-text-secondary">/ 42</span>
            </p>
          </div>
          <div className="bg-bg p-3 rounded-2xl border border-border">
            <span className="text-[10px] text-text-secondary font-medium uppercase">Compliance</span>
            <p className={`text-xl font-bold mt-1 ${
              stats.complianceBand?.color === 'success'
                ? 'text-success'
                : stats.complianceBand?.color === 'good-success'
                  ? 'text-success/80'
                  : stats.complianceBand?.color === 'warning'
                    ? 'text-warning'
                    : 'text-danger'
            }`}>
              {stats.compliancePct}%
            </p>
          </div>
        </div>
        {stats.compliancePct < 50 && (
          <div className="bg-danger/5 border border-danger/20 rounded-xl p-2.5 mb-4 text-center">
            <p className="text-xs text-danger font-bold uppercase tracking-wider text-[10px]">
              ⚠️ Excluded from Primary Analysis
            </p>
            <p className="text-[10px] text-text-secondary mt-0.5">
              Due to insufficient survey completion (&lt;50%).
            </p>
          </div>
        )}
        <div className="border-t border-border/50 pt-3">
          <p className="text-xs text-text-secondary">
            <strong>Assigned Chronotype:</strong> {stats.chronotype.label}
          </p>
          <p className="text-xs text-text-secondary mt-1">
            {stats.chronotype.description}
          </p>
          {stats.disruptedDaysCount > 0 && (
            <p className="text-xs text-warning mt-2 font-medium">
              ⚠️ You flagged {stats.disruptedDaysCount} day(s) as disrupted (exams, travel, etc.).
            </p>
          )}
        </div>
      </div>

      {/* SECTION 2: Rumination Patterns */}
      <div className="card mb-6">
        <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary mb-2">
          2. Rumination Patterns
        </h2>
        <p className="text-xs text-text-secondary mb-4 leading-relaxed">
          Dwelling on problems and negative thoughts across the study period (scored 1 to 7).
        </p>
        <div className="h-48 w-full mb-3">
          {stats.ruminationData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.ruminationData} margin={{ left: -30, right: 10, top: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 10 }} />
                <YAxis domain={[1, 7]} ticks={[1, 2, 3, 4, 5, 6, 7]} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="rumination"
                  stroke="#3D5A80"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#3D5A80' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center bg-bg rounded-xl border border-dashed border-border">
              <span className="text-xs text-text-secondary">No completed evening surveys.</span>
            </div>
          )}
        </div>
        <p className="text-xs font-medium text-text-primary border-t border-border/50 pt-2.5">
          ℹ️ {getRuminationSummarySentence()}
        </p>
      </div>

      {/* SECTION 3: Procrastination Patterns */}
      <div className="card mb-6">
        <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary mb-2">
          3. Task Delay & Rumination
        </h2>
        <p className="text-xs text-text-secondary mb-4 leading-relaxed">
          Comparing average daily academic delay (1–7) on low vs. high rumination days (median split).
        </p>
        <div className="h-48 w-full mb-3">
          {stats.highLowComparison.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.highLowComparison} margin={{ left: -30, right: 10, top: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 7]} ticks={[0, 2, 4, 6]} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="averageProcrastination" radius={[8, 8, 0, 0]}>
                  {stats.highLowComparison.map((entry, idx) => (
                    <Cell key={`cell-${idx}`} fill={idx === 0 ? '#7FB3A3' : '#8E7DBE'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center bg-bg rounded-xl border border-dashed border-border">
              <span className="text-xs text-text-secondary">Not enough data to calculate comparison.</span>
            </div>
          )}
        </div>
        <p className="text-xs font-medium text-text-primary border-t border-border/50 pt-2.5">
          ℹ️ {getProcrastinationSummarySentence()}
        </p>
      </div>

      {/* SECTION 4: Sleep & Wake Patterns */}
      <div className="card mb-6">
        <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary mb-3">
          4. Sleep & Wake Patterns
        </h2>
        <div className="space-y-3">
          <div className="flex justify-between items-center border-b border-border/50 pb-2">
            <span className="text-xs text-text-secondary">Average Wake-Up Time</span>
            <span className="text-sm font-semibold text-text-primary">{stats.sleepWakeStats.avgWake}</span>
          </div>
          <div className="flex justify-between items-center border-b border-border/50 pb-2">
            <span className="text-xs text-text-secondary">Average Bedtime</span>
            <span className="text-sm font-semibold text-text-primary">{stats.sleepWakeStats.avgSleep}</span>
          </div>
          <div>
            <span className="text-xs text-text-secondary block mb-1">Wake-up Consistency</span>
            <span className="text-xs font-medium text-text-primary block">
              {stats.sleepWakeStats.variability}
            </span>
          </div>
        </div>
      </div>

      {/* SECTION 5: Social Media Pattern */}
      <div className="card mb-6">
        <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary mb-3">
          5. Social Media Interaction
        </h2>
        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-xs text-text-secondary mb-1">
              <span>Avg Daily Scroll Time</span>
              <span className="font-semibold text-text-primary">{stats.socialMediaStats.avgUse} / 7</span>
            </div>
            <div className="progress-bar-track">
              <div className="progress-bar-fill bg-accent-afternoon" style={{ width: `${(stats.socialMediaStats.avgUse / 7) * 100}%` }} />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs text-text-secondary mb-1">
              <span>Avg Scroll Rumination / Comparison</span>
              <span className="font-semibold text-text-primary">{stats.socialMediaStats.avgRum} / 7</span>
            </div>
            <div className="progress-bar-track">
              <div className="progress-bar-fill bg-secondary" style={{ width: `${(stats.socialMediaStats.avgRum / 7) * 100}%` }} />
            </div>
          </div>
          <p className="text-[11px] text-text-secondary italic leading-relaxed">
            Note: This measures how much you compare yourself or feel unsettled while browsing, which often correlates with general daily stress levels.
          </p>
        </div>
      </div>

      {/* SECTION 6: Closing Message */}
      <div className="card border-primary/20 bg-primary-light/30 mb-6 p-4">
        <p className="text-xs text-text-primary leading-relaxed font-medium">
          Thank you for completing this 14-day study. Your consistent participation helps advance our understanding of how medical students experience their daily academic lives.
        </p>
        <p className="text-[11px] text-text-secondary mt-2 leading-relaxed">
          Remember: these patterns are descriptive observations, not clinical diagnoses or judgements. If any of these reflections spark questions, the resources on the next page may be helpful.
        </p>
      </div>

      <button
        onClick={onComplete}
        className="btn btn-primary w-full py-3 font-bold text-lg shadow-md"
      >
        View Support Resources →
      </button>
    </div>
  );
}
