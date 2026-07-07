import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useSimulatedClock } from '../../contexts/SimulatedClockContext';
import { getActiveParticipant } from '../../data/participantRepo';
import { getEmaResponse, saveEmaResponse } from '../../data/emaRepo';
import { logCompliance, getComplianceForParticipant, getCompliancePercentage, getComplianceBand } from '../../data/complianceRepo';
import { getStudyDay, getCurrentWindow, getNextWindow, WINDOWS, formatWindowTime, getWindowTimes } from '../../utils/windowLogic';
import MorningSurvey from './surveys/MorningSurvey';
import AfternoonSurvey from './surveys/AfternoonSurvey';
import EveningSurvey from './surveys/EveningSurvey';
import NoSurveyPage from './NoSurveyPage';
import MicroFeedback from './surveys/MicroFeedback';
import { addDays, isAfter } from 'date-fns';
import { requestNotificationPermission, triggerLocalNotification } from '../../utils/notifications';


export default function EmaRouter() {
  const navigate = useNavigate();
  const { simulatedNow, getSimulatedNow } = useSimulatedClock();
  const [participant, setParticipant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [feedbackActive, setFeedbackActive] = useState(false);
  
  // Router states
  const [routingState, setRoutingState] = useState({
    activeWindow: null,
    isSubmitted: false,
    studyDay: 0,

    nextWindow: null,
    status: 'no_window' // 'no_window' | 'already_submitted' | 'window_closed'
  });

  const checkRouting = useCallback(async (part) => {
    if (!part) {
      navigate('/welcome');
      return;
    }
    if (!part.baselineComplete) {
      navigate('/baseline/demographics');
      return;
    }

    const now = getSimulatedNow();
    const day = getStudyDay(part.enrollmentDate, now);

    // Day 15+ goes to exit flow
    if (day >= 15) {
      navigate('/exit');
      return;
    }

    const group = part.groupAssignment;
    const currentWin = getCurrentWindow(group, now);
    const nextWin = getNextWindow(group, now);

    let isSubmitted = false;
    let status = 'no_window';

    // Auto-log missed surveys for past windows on previous days or earlier today
    await checkAndLogMissed(part, now, day);

    if (currentWin) {
      const response = await getEmaResponse(part.participantCode, day, currentWin.surveyType);
      if (response && response.completed) {
        isSubmitted = true;
        status = 'already_submitted';
      } else {
        status = 'survey_open';
      }
    } else {
      status = 'no_window';
    }

    setRoutingState({
      activeWindow: currentWin,
      isSubmitted,
      studyDay: day,
      nextWindow: nextWin,
      status
    });
  }, [getSimulatedNow, navigate]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const active = await getActiveParticipant();
      if (active) {
        setParticipant(active);
        await checkRouting(active);
      } else {
        navigate('/welcome');
      }
      setLoading(false);
    }
    load();
  }, [navigate, checkRouting]);

  useEffect(() => {
    if (participant && !loading) {
      checkRouting(participant);
    }
  }, [simulatedNow, participant, loading, checkRouting]);

  useEffect(() => {
    // Request notification permission on first load
    requestNotificationPermission();
  }, []);

  // Trigger local notification when a window opens
  useEffect(() => {
    if (routingState.status === 'survey_open' && routingState.activeWindow && participant) {
      const { surveyType } = routingState.activeWindow;
      const day = routingState.studyDay;
      const code = participant.participantCode;
      
      const key = `mindtrace_notified_${code}_d${day}_${surveyType}`;
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, 'true');
        
        let title = 'MindTrace Survey Open';
        let body = 'A new 2-minute study check-in is available.';
        
        if (surveyType === 'M') {
          title = '🌅 MindTrace Morning Check-in';
          body = 'Good morning! Your morning survey is now open — takes less than 2 minutes.';
        } else if (surveyType === 'A') {
          title = '☀️ MindTrace Afternoon Check-in';
          body = 'Afternoon check-in is open. Quick 2-minute survey before your window closes.';
        } else if (surveyType === 'E') {
          title = '🌙 MindTrace Evening Reflection';
          body = 'Your evening survey is open — last one for today, plus a short question about your day.';
        }
        
        triggerLocalNotification(title, { body });
      }
    }
  }, [routingState.status, routingState.activeWindow, routingState.studyDay, participant]);


  // Helper to log missed surveys up to current simulated time
  const checkAndLogMissed = async (part, now, currentDay) => {
    const code = part.participantCode;
    const group = part.groupAssignment;
    const enrollment = new Date(part.enrollmentDate);

    // We scan day 1 to currentDay.
    // For each day, we check M, A, E.
    for (let day = 1; day <= currentDay; day++) {
      const surveyTypes = ['M', 'A', 'E'];
      for (const st of surveyTypes) {
        const dayOffset = day; 
        const refDate = addDays(enrollment, dayOffset);
        const { openTime, closeTime } = getWindowTimes(group, st, refDate);

        // If the window's closeTime has already passed in simulated time:
        if (isAfter(now, closeTime)) {
          // Check compliance log or emaResponse
          const existingResponse = await getEmaResponse(code, day, st);
          const complianceRecords = await getComplianceForParticipant(code);
          const hasRecord = complianceRecords.some(r => r.studyDay === day && r.surveyType === st);

          if (!hasRecord) {
            let finalStatus = 'missed';
            if (existingResponse) {
              if (existingResponse.completed) {
                finalStatus = 'submitted';
              } else if (existingResponse.partialFlag) {
                finalStatus = 'partial';
              }
            }
            await logCompliance({
              participantCode: code,
              studyDay: day,
              surveyType: st,
              status: finalStatus
            });

            // Also ensure the emaResponse is marked as partial_incomplete if it was in progress but window closed
            if (existingResponse && !existingResponse.completed) {
              await saveEmaResponse({
                ...existingResponse,
                completed: false,
                partialFlag: true, // partial incomplete
                submissionTime: null
              });
            }
          }
        }
      }
    }
  };

  const handleSurveyComplete = async (options) => {
    if (options?.showFeedback) {
      setFeedbackActive(true);
    } else if (participant) {
      await checkRouting(participant);
    }
  };


  if (loading) {
    return (
      <div className="screen-container justify-center items-center">
        <div className="animate-pulse-slow text-text-secondary">Loading your portal...</div>
      </div>
    );
  }

  if (feedbackActive && participant) {
    return (
      <MicroFeedback
        participantCode={participant.participantCode}
        studyDay={routingState.studyDay}
        onDone={async () => {
          setFeedbackActive(false);
          await checkRouting(participant);
        }}
      />
    );
  }



  // Render the survey if open and not submitted

  if (routingState.status === 'survey_open' && routingState.activeWindow) {
    const { surveyType, openTime, closeTime } = routingState.activeWindow;
    const props = {
      participantCode: participant.participantCode,
      studyDay: routingState.studyDay,
      surveyType,
      windowOpenTime: openTime,
      windowCloseTime: closeTime,
      onComplete: handleSurveyComplete
    };

    return (
      <div className="min-h-screen bg-bg">
        {/* Floating Settings Gear */}
        <div className="absolute top-4 right-4 z-50">
          <Link to="/settings" className="p-2 rounded-full hover:bg-primary-light text-primary transition-all duration-200">
            ⚙️
          </Link>
        </div>
        {surveyType === 'M' && <MorningSurvey {...props} />}
        {surveyType === 'A' && <AfternoonSurvey {...props} />}
        {surveyType === 'E' && <EveningSurvey {...props} />}
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-bg">
      {/* Floating Settings Gear */}
      <div className="absolute top-4 right-4 z-50">
        <Link to="/settings" className="p-2 rounded-full hover:bg-primary-light text-primary transition-all duration-200">
          ⚙️
        </Link>
      </div>
      <NoSurveyPage 
        status={routingState.status} 
        nextWindowTime={routingState.nextWindow?.openTime} 
        studyDay={routingState.studyDay} 
      />
    </div>
  );
}
