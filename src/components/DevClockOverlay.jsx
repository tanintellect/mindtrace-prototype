import React from 'react';
import { useSimulatedClock } from '../contexts/SimulatedClockContext';
import { format } from 'date-fns';

/**
 * Dev-mode clock overlay — shows simulated time when dev mode is active.
 * Only visible when timeScale !== 1 or manualOverride is set, or ?dev=true is in URL.
 */
export default function DevClockOverlay() {
  const { simulatedNow, timeScale } = useSimulatedClock();

  const isDevMode =
    typeof window !== 'undefined' &&
    (new URLSearchParams(window.location.search).get('dev') === 'true' ||
      localStorage.getItem('mindtrace_devMode') === 'true');

  const isAccelerated = timeScale !== 1;

  if (!isDevMode && !isAccelerated) return null;

  return (
    <div className="dev-clock">
      <span>
        ⏱ Simulated: {format(simulatedNow, 'EEE, MMM d yyyy HH:mm:ss')}
        {isAccelerated && (
          <span className="ml-2 text-accent-morning">({timeScale}x speed)</span>
        )}
      </span>
    </div>
  );
}
