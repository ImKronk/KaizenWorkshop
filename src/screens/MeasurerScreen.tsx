// ============================================================
// MEASURER SCREEN — Simple question: did it hit or not?
// No assumptions, no system detection shown. Measurer decides.
// ============================================================

import { useStore } from '../store/useStore';
import { StatusBadge } from '../components/StatusBadge';
import { ActionButton } from '../components/ActionButton';
import { LiveTimer } from '../components/LiveTimer';
import { TIME_TARGETS } from '../types';

export function MeasurerScreen() {
  const { workflow, measurerConfirmHit, currentTarget } = useStore();
  const w = workflow;
  const target = currentTarget();

  const stateVariant = (
    w.measurerState === 'waiting' ? 'waiting' :
    w.measurerState === 'confirming_hit' ? 'active' :
    'done'
  ) as 'waiting' | 'active' | 'done';

  return (
    <div className="flex flex-col items-center gap-3 p-4 w-full fade-in">
      <div className="flex items-center gap-2">
        <span className="text-xl">📏</span>
        <h2 className="text-lg font-bold">Measurer</h2>
      </div>

      <StatusBadge variant={stateVariant}>
        {w.measurerState === 'waiting' ? 'WAITING' :
         w.measurerState === 'confirming_hit' ? 'DID IT HIT?' :
         'CONFIRMED ✓'}
      </StatusBadge>

      {/* Waiting */}
      {w.measurerState === 'waiting' && (
        <p className="text-text-dim text-sm text-center">Waiting for shot...</p>
      )}

      {/* DID IT HIT? — direct question, no assumption */}
      {w.measurerState === 'confirming_hit' && (
        <div className="w-full space-y-3 fade-in">
          {/* Target info for reference */}
          <div className="flex justify-between items-center bg-surface-2 rounded-xl p-3 text-sm">
            <div>
              <p className="text-text-dim text-xs">Landing</p>
              <p className="text-lg font-bold tabular-nums">{w.systemLandingPosition} cm</p>
            </div>
            <div className="text-right">
              <p className="text-text-dim text-xs">Target</p>
              <p className="text-lg font-semibold tabular-nums">{target.distance} cm <span className="text-xs text-text-dim">±{target.tolerance}</span></p>
            </div>
          </div>

          <p className="text-lg font-bold text-center">Did it hit the target?</p>
          <div className="grid grid-cols-2 gap-2">
            <ActionButton onClick={() => measurerConfirmHit(true)} variant="success" size="lg" pulse>
              ✓ HIT
            </ActionButton>
            <ActionButton onClick={() => measurerConfirmHit(false)} variant="danger" size="lg" pulse>
              ✗ MISS
            </ActionButton>
          </div>
        </div>
      )}

      {/* Confirmed */}
      {w.measurerState === 'confirmed' && (
        <div className={`rounded-xl p-3 w-full text-center fade-in ${
          w.measurerConfirmedHit ? 'bg-success/10' : 'bg-danger/10'
        }`}>
          <p className={`font-bold ${w.measurerConfirmedHit ? 'text-success' : 'text-danger'}`}>
            {w.measurerConfirmedHit ? '✓ HIT confirmed' : '✗ MISS confirmed'}
          </p>
        </div>
      )}

      <LiveTimer startTime={w.measurerStartTime} targetSeconds={TIME_TARGETS.measurer} label="Time" />
    </div>
  );
}
