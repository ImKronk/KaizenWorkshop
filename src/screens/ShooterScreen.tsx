import { useStore } from '../store/useStore';
import { TIME_TARGETS } from '../types';
import { useState, useEffect } from 'react';

export function ShooterScreen() {
  const { workflow, shooterPlaceBall, shooterSetAngle, shooterThrow, currentTarget } = useStore();
  const w = workflow;
  const target = currentTarget();

  const isComplete = w.cyclePhase === 'session_complete';

  const step =
    w.shooterState === 'placing_ball' ? 0 :
    w.shooterState === 'setting_angle' ? 1 :
    w.shooterState === 'ready_to_throw' ? 2 : -1;

  const steps = [
    { label: 'PLACE\nBALL', icon: '⚪', action: shooterPlaceBall },
    { label: 'SET\nANGLE', icon: '📐', action: shooterSetAngle },
    { label: 'THROW', icon: '🚀', action: shooterThrow },
  ];

  // Simple elapsed timer
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!w.shooterStartTime) { setElapsed(0); return; }
    const iv = setInterval(() => setElapsed((Date.now() - w.shooterStartTime!) / 1000), 100);
    return () => clearInterval(iv);
  }, [w.shooterStartTime]);

  const isOver = elapsed > TIME_TARGETS.shooter;

  return (
    <div className="flex flex-col h-full bg-white text-gray-900 border-2 border-black rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b-2 border-black">
        <div className="flex items-center gap-2">
          <span className="text-xl">🎯</span>
          <div>
            <p className="font-black text-base text-gray-900">Shooter</p>
            <p className="text-gray-600 text-xs font-medium">
              {isComplete ? 'Session complete' :
               w.shooterState === 'waiting_angle' ? 'Waiting for angle...' :
               w.shooterState === 'waiting_ball' ? 'Waiting for ball...' :
               w.shooterState === 'thrown' ? 'Shot fired' :
               `Step ${step + 1} of 3`}
            </p>
          </div>
        </div>
        {/* Timer */}
        <span className={`text-lg font-black tabular-nums ${isOver ? 'text-red-600' : 'text-gray-800'}`}>
          {elapsed.toFixed(1)}s
        </span>
      </div>

      {/* Angle display */}
      <div className="flex items-center justify-center flex-1 px-4">
        {w.currentAngle !== null && !isComplete ? (
          <div className="text-center">
            <p className="text-gray-500 text-xs font-bold uppercase tracking-widest">Angle</p>
            <p className="text-6xl font-black tabular-nums text-blue-700 leading-none">{w.currentAngle}°</p>
            <p className="text-gray-500 text-xs font-semibold mt-1">{target.name} · {target.distance} cm</p>
          </div>
        ) : isComplete ? (
          <p className="text-green-700 text-2xl font-black">🏆 ALL DONE</p>
        ) : (
          <p className="text-gray-400 text-sm font-semibold">Waiting for angle...</p>
        )}
      </div>

      {/* Step dots */}
      {step >= 0 && (
        <div className="flex justify-center gap-2 pb-2">
          {steps.map((_, i) => (
            <div key={i} className={`h-1.5 rounded-full transition-all ${
              i === step ? 'w-5 bg-blue-600' :
              i < step ? 'w-1.5 bg-green-600' :
              'w-1.5 bg-gray-300'
            }`} />
          ))}
        </div>
      )}

      {/* Buttons */}
      <div className="grid grid-cols-3 gap-2 p-3">
        {steps.map((s, i) => {
          const isCurrentStep = step === i;
          const isDone = step > i || w.shooterState === 'thrown';
          const isDisabled = !isCurrentStep && !isDone;
          return (
            <button
              key={i}
              onClick={isCurrentStep ? s.action : undefined}
              disabled={isDisabled}
              className={`
                flex flex-col items-center justify-center gap-1 py-3
                rounded-xl font-black text-xs border-2 transition-all select-none
                ${isCurrentStep
                  ? 'bg-blue-600 text-white border-blue-800 cursor-pointer shadow-md'
                  : isDone
                    ? 'bg-green-100 text-green-800 border-green-600 cursor-default'
                    : 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'}
              `}
            >
              <span className="text-lg leading-none">{isDone && !isCurrentStep ? '✓' : s.icon}</span>
              <span className="whitespace-pre-wrap text-center leading-tight">{s.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
