import { useState, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { TIME_TARGETS } from '../types';

export function AnalystScreen() {
  const {
    workflow, currentTarget,
    analystConfirmAngle, analystAdjustAngle, startFirstCycle, cycleCount,
  } = useStore();

  const w = workflow;
  const target = currentTarget();

  const [adjustedAngle, setAdjustedAngle] = useState<number>(45);
  const [showAdjust, setShowAdjust] = useState(false);

  useEffect(() => {
    if (w.systemSuggestedAngle !== null) {
      setAdjustedAngle(w.systemSuggestedAngle);
      setShowAdjust(false);
    }
  }, [w.systemSuggestedAngle]);

  const isIdle = w.cyclePhase === 'idle';
  const isSessionComplete = w.cyclePhase === 'session_complete';
  const isConfirming = w.analystState === 'confirming_angle';
  const isConfirmed = w.analystState === 'confirmed';
  const isWaiting = w.analystState === 'waiting' && !isIdle && !isSessionComplete;

  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!w.analystStartTime) { setElapsed(0); return; }
    const iv = setInterval(() => setElapsed((Date.now() - w.analystStartTime!) / 1000), 100);
    return () => clearInterval(iv);
  }, [w.analystStartTime]);

  const isOver = elapsed > TIME_TARGETS.analyst;

  return (
    <div className="flex flex-col h-full bg-white text-gray-900 border-2 border-black rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b-2 border-black">
        <div className="flex items-center gap-2">
          <span className="text-xl">🧠</span>
          <div>
            <p className="font-black text-base text-gray-900">Analyst</p>
            <p className="text-gray-600 text-xs font-medium">
              {isSessionComplete ? 'Session complete' :
               isIdle ? 'Ready to start' :
               isWaiting ? (
                 w.cyclePhase === 'shooter_loading' || w.cyclePhase === 'waiting_fetcher' ? 'Shooter preparing...' :
                 w.cyclePhase === 'thrown' ? 'Detecting hit...' :
                 'Measurer confirming...'
               ) :
               isConfirming ? 'Confirm angle?' :
               isConfirmed ? `Angle ${w.currentAngle}° sent` : ''}
            </p>
          </div>
        </div>
        <span className={`text-lg font-black tabular-nums ${isOver ? 'text-red-600' : 'text-gray-800'}`}>
          {isConfirming ? `${elapsed.toFixed(1)}s` : ''}
        </span>
      </div>

      {/* Centre info */}
      <div className="flex items-center justify-center flex-1 px-4 py-3">
        {isSessionComplete && (
          <div className="text-center">
            <p className="text-4xl">🏆</p>
            <p className="text-green-700 text-xl font-black mt-1">ALL TARGETS DONE</p>
          </div>
        )}
        {(isIdle || isWaiting) && !isSessionComplete && (
          <p className="text-gray-400 text-sm font-semibold">
            {isIdle ? 'Press Start to begin' : 'Waiting...'}
          </p>
        )}
        {isConfirmed && !isSessionComplete && (
          <div className="text-center">
            <p className="text-gray-500 text-xs font-bold uppercase tracking-widest">Sent</p>
            <p className="text-6xl font-black tabular-nums text-green-700 leading-none">{w.currentAngle}°</p>
            <p className="text-gray-500 text-xs font-semibold mt-1">→ Shooter</p>
          </div>
        )}
        {isConfirming && (
          <div className="text-center w-full">
            <div className={`inline-block px-3 py-1 rounded-lg text-xs font-black mb-2 border-2 ${
              w.measurerConfirmedHit
                ? 'bg-green-100 text-green-800 border-green-600'
                : 'bg-red-100 text-red-800 border-red-600'
            }`}>
              {w.measurerConfirmedHit ? '✓ HIT' : '✗ MISS'}
            </div>

            {!showAdjust ? (
              <div>
                <p className="text-gray-500 text-xs font-bold uppercase tracking-widest">System Angle</p>
                <p className="text-6xl font-black tabular-nums text-blue-700 leading-none">{w.systemSuggestedAngle}°</p>
                <p className="text-gray-500 text-xs font-semibold mt-1">{target.name} · {target.distance} cm</p>
              </div>
            ) : (
              <div>
                <p className="text-gray-500 text-xs font-bold uppercase tracking-widest mb-2">Adjust Angle</p>
                <div className="flex items-center justify-center gap-1.5">
                  <button onClick={() => setAdjustedAngle(Math.max(15, adjustedAngle - 5))}
                    className="bg-gray-200 hover:bg-gray-300 border-2 border-gray-400 rounded-lg w-9 h-9 font-black text-xs cursor-pointer text-gray-800">−5</button>
                  <button onClick={() => setAdjustedAngle(Math.max(15, adjustedAngle - 1))}
                    className="bg-gray-200 hover:bg-gray-300 border-2 border-gray-400 rounded-lg w-9 h-9 font-black text-xs cursor-pointer text-gray-800">−1</button>
                  <p className="text-4xl font-black tabular-nums text-orange-600 w-20 text-center">{adjustedAngle}°</p>
                  <button onClick={() => setAdjustedAngle(Math.min(85, adjustedAngle + 1))}
                    className="bg-gray-200 hover:bg-gray-300 border-2 border-gray-400 rounded-lg w-9 h-9 font-black text-xs cursor-pointer text-gray-800">+1</button>
                  <button onClick={() => setAdjustedAngle(Math.min(85, adjustedAngle + 5))}
                    className="bg-gray-200 hover:bg-gray-300 border-2 border-gray-400 rounded-lg w-9 h-9 font-black text-xs cursor-pointer text-gray-800">+5</button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Buttons */}
      <div className="grid grid-cols-2 gap-2 p-3">
        {isSessionComplete ? (
          <button
            onClick={() => useStore.getState().resetSession()}
            className="col-span-2 flex flex-col items-center justify-center gap-1 py-4 rounded-xl font-black text-sm bg-blue-600 text-white border-2 border-blue-800 cursor-pointer shadow-md"
          >
            <span className="text-xl">↺</span>
            <span>RESET SESSION</span>
          </button>
        ) : isIdle ? (
          <button
            onClick={startFirstCycle}
            className="col-span-2 flex flex-col items-center justify-center gap-1 py-4 rounded-xl font-black text-sm bg-green-600 text-white border-2 border-green-800 cursor-pointer shadow-md"
          >
            <span className="text-xl">▶</span>
            <span>{cycleCount === 0 ? 'START FIRST CYCLE' : 'START NEW CYCLE'}</span>
          </button>
        ) : !showAdjust ? (
          <>
            <button
              onClick={isConfirming ? analystConfirmAngle : undefined}
              disabled={!isConfirming}
              className={`
                flex flex-col items-center justify-center gap-1 py-4
                rounded-xl font-black text-sm border-2 transition-all select-none
                ${isConfirming
                  ? 'bg-green-600 text-white border-green-800 cursor-pointer shadow-md'
                  : 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'}
              `}
            >
              <span className="text-2xl leading-none">✓</span>
              <span>CONFIRM</span>
              {isConfirming && <span className="text-xs opacity-80">{w.systemSuggestedAngle}°</span>}
            </button>

            <button
              onClick={isConfirming ? () => setShowAdjust(true) : undefined}
              disabled={!isConfirming}
              className={`
                flex flex-col items-center justify-center gap-1 py-4
                rounded-xl font-black text-sm border-2 transition-all select-none
                ${isConfirming
                  ? 'bg-orange-500 text-white border-orange-700 cursor-pointer shadow-md'
                  : 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'}
              `}
            >
              <span className="text-2xl leading-none">✎</span>
              <span>ADJUST</span>
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => analystAdjustAngle(adjustedAngle)}
              className="flex flex-col items-center justify-center gap-1 py-4 rounded-xl font-black text-sm bg-orange-500 text-white border-2 border-orange-700 cursor-pointer shadow-md"
            >
              <span className="text-2xl leading-none">📤</span>
              <span>SEND {adjustedAngle}°</span>
            </button>
            <button
              onClick={() => setShowAdjust(false)}
              className="flex flex-col items-center justify-center gap-1 py-4 rounded-xl font-black text-sm bg-gray-200 text-gray-800 border-2 border-gray-400 cursor-pointer hover:bg-gray-300"
            >
              <span className="text-2xl leading-none">✕</span>
              <span>CANCEL</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
