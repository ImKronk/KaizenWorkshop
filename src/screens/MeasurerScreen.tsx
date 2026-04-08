import { useStore } from '../store/useStore';
import { TIME_TARGETS } from '../types';
import { useState, useEffect } from 'react';

export function MeasurerScreen() {
  const { workflow, measurerConfirmHit, currentTarget } = useStore();
  const w = workflow;
  const target = currentTarget();

  const isWaiting = w.measurerState === 'waiting';
  const isConfirming = w.measurerState === 'confirming_hit';
  const isConfirmed = w.measurerState === 'confirmed';

  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!w.measurerStartTime) { setElapsed(0); return; }
    const iv = setInterval(() => setElapsed((Date.now() - w.measurerStartTime!) / 1000), 100);
    return () => clearInterval(iv);
  }, [w.measurerStartTime]);

  const isOver = elapsed > TIME_TARGETS.measurer;

  return (
    <div className="flex flex-col h-full bg-white text-gray-900 border-2 border-black rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b-2 border-black">
        <div className="flex items-center gap-2">
          <span className="text-xl">📏</span>
          <div>
            <p className="font-black text-base text-gray-900">Measurer</p>
            <p className="text-gray-600 text-xs font-medium">
              {isWaiting ? 'Waiting for shot...' :
               isConfirming ? 'Did it hit the target?' :
               `${w.measurerConfirmedHit ? 'HIT' : 'MISS'} confirmed`}
            </p>
          </div>
        </div>
        <span className={`text-lg font-black tabular-nums ${isOver ? 'text-red-600' : 'text-gray-800'}`}>
          {elapsed.toFixed(1)}s
        </span>
      </div>

      {/* Centre info */}
      <div className="flex items-center justify-center flex-1 px-4 py-3">
        {isWaiting && (
          <p className="text-gray-400 text-sm font-semibold">Waiting for shot...</p>
        )}
        {isConfirming && (
          <div className="text-center">
            <p className="text-gray-500 text-xs font-bold uppercase tracking-widest">Landing</p>
            <p className="text-6xl font-black tabular-nums text-blue-700 leading-none">{w.systemLandingPosition}</p>
            <p className="text-gray-500 text-xs font-semibold mt-1">cm · Target {target.distance} cm ±{target.tolerance}</p>
          </div>
        )}
        {isConfirmed && (
          <div className={`text-center px-6 py-3 rounded-xl border-2 ${
            w.measurerConfirmedHit ? 'bg-green-50 border-green-600' : 'bg-red-50 border-red-600'
          }`}>
            <p className={`text-3xl font-black ${w.measurerConfirmedHit ? 'text-green-700' : 'text-red-700'}`}>
              {w.measurerConfirmedHit ? '✓ HIT' : '✗ MISS'}
            </p>
            <p className="text-gray-500 text-xs font-semibold mt-1">Sent to Analyst</p>
          </div>
        )}
      </div>

      {/* Buttons */}
      <div className="grid grid-cols-2 gap-2 p-3">
        <button
          onClick={isConfirming ? () => measurerConfirmHit(true) : undefined}
          disabled={!isConfirming}
          className={`
            flex flex-col items-center justify-center gap-1 py-4
            rounded-xl font-black text-sm border-2 transition-all select-none
            ${isConfirming
              ? 'bg-green-600 text-white border-green-800 cursor-pointer shadow-md'
              : isConfirmed && w.measurerConfirmedHit
                ? 'bg-green-100 text-green-800 border-green-600 cursor-default'
                : 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'}
          `}
        >
          <span className="text-2xl leading-none">{isConfirmed && w.measurerConfirmedHit ? '✓' : '🎯'}</span>
          <span>HIT</span>
        </button>

        <button
          onClick={isConfirming ? () => measurerConfirmHit(false) : undefined}
          disabled={!isConfirming}
          className={`
            flex flex-col items-center justify-center gap-1 py-4
            rounded-xl font-black text-sm border-2 transition-all select-none
            ${isConfirming
              ? 'bg-red-600 text-white border-red-800 cursor-pointer shadow-md'
              : isConfirmed && !w.measurerConfirmedHit
                ? 'bg-red-100 text-red-800 border-red-600 cursor-default'
                : 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'}
          `}
        >
          <span className="text-2xl leading-none">{isConfirmed && !w.measurerConfirmedHit ? '✓' : '❌'}</span>
          <span>MISS</span>
        </button>
      </div>
    </div>
  );
}
