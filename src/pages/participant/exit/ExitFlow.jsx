import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSimulatedClock } from '../../../contexts/SimulatedClockContext';
import { getActiveParticipant, updateParticipant } from '../../../data/participantRepo';
import { getExitResponses, saveExitResponses } from '../../../data/exitRepo';
import PPS12Step from './PPS12Step';
import ReflectionStep from './ReflectionStep';
import DebriefReveal from './DebriefReveal';
import DebriefWithdrawal from './DebriefWithdrawal';
import PersonalizedReport from './PersonalizedReport';
import ResourcesScreen from './ResourcesScreen';

export default function ExitFlow() {
  const navigate = useNavigate();
  const { simulatedNow, getSimulatedNow } = useSimulatedClock();
  const [participant, setParticipant] = useState(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(true);
  
  // State to pass exit questionnaire answers through the steps
  const [exitData, setExitData] = useState({
    PPS12_total: null,
    PPS12_items: [],
    optionalText1: '',
    optionalText2: '',
    optionalText3: ''
  });

  useEffect(() => {
    async function load() {
      const active = await getActiveParticipant();
      if (!active) {
        navigate('/screening');
        return;
      }
      setParticipant(active);

      // Check if exit survey results already exist in IndexedDB
      const existingExit = await getExitResponses(active.participantCode);
      if (active.studyComplete || existingExit) {
        if (existingExit) {
          setExitData({
            PPS12_total: existingExit.PPS12_total,
            PPS12_items: existingExit.PPS12_items,
            optionalText1: existingExit.optionalText1,
            optionalText2: existingExit.optionalText2,
            optionalText3: existingExit.optionalText3
          });
        }
        // Jump directly to report step if already completed
        setCurrentStep(4);
      }
      setLoading(false);
    }
    load();
  }, [navigate]);

  const handlePPS12Complete = (total, items) => {
    setExitData(prev => ({ ...prev, PPS12_total: total, PPS12_items: items }));
    setCurrentStep(1);
  };

  const handleReflectionComplete = async (text1, text2, text3) => {
    const updated = {
      ...exitData,
      optionalText1: text1,
      optionalText2: text2,
      optionalText3: text3
    };
    setExitData(updated);

    // Save early draft to database
    await saveExitResponses({
      participantCode: participant.participantCode,
      PPS12_total: updated.PPS12_total,
      PPS12_items: updated.PPS12_items,
      optionalText1: updated.optionalText1,
      optionalText2: updated.optionalText2,
      optionalText3: updated.optionalText3,
      submissionTimestamp: getSimulatedNow().toISOString()
    });

    setCurrentStep(2);
  };

  const handleDebriefRevealComplete = () => {
    setCurrentStep(3);
  };

  const handleDebriefWithdrawalComplete = async (choice) => {
    if (choice === 'withdraw') {
      navigate('/withdraw');
    } else {
      // 48 hours simulated withdrawal deadline
      const deadline = new Date(getSimulatedNow().getTime() + 48 * 60 * 60 * 1000);
      localStorage.setItem('mindtrace_withdrawal_deadline', deadline.toISOString());
      
      // Update participant record (studyComplete is officially true once debrief sequence is walked through)
      await updateParticipant(participant.participantCode, { studyComplete: true });
      setCurrentStep(4);
    }
  };

  const handleReportComplete = () => {
    setCurrentStep(5);
  };

  const handleResourcesComplete = async () => {
    // Complete study flow
    await updateParticipant(participant.participantCode, { studyComplete: true });
    navigate('/');
  };

  if (loading) {
    return (
      <div className="screen-container justify-center items-center">
        <p className="text-text-secondary animate-pulse-slow">Loading Exit Flow...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg">
      {currentStep === 0 && (
        <PPS12Step onComplete={handlePPS12Complete} />
      )}
      {currentStep === 1 && (
        <ReflectionStep onComplete={handleReflectionComplete} />
      )}
      {currentStep === 2 && (
        <DebriefReveal onComplete={handleDebriefRevealComplete} />
      )}
      {currentStep === 3 && (
        <DebriefWithdrawal onComplete={handleDebriefWithdrawalComplete} />
      )}
      {currentStep === 4 && (
        <PersonalizedReport participantCode={participant.participantCode} onComplete={handleReportComplete} />
      )}
      {currentStep === 5 && (
        <ResourcesScreen onComplete={handleResourcesComplete} />
      )}
    </div>
  );
}
