// ============================================================
// SHOOTER SCREEN — Compact version for main page grid
// READ ANGLE → PLACE BALL → SET ANGLE → THROW
// ============================================================

import { useStore } from '../store/useStore';
import { StatusBadge } from '../components/StatusBadge';
import { ActionButton } from '../components/ActionButton';
import { LiveTimer } from '../components/LiveTimer';
import { TIME_TARGETS } from '../types';

export function ShooterScreen() {
  const { workflow, shooterPlaceBall, shooterSetAngle, shooterThrow, currentTarget } = useStore();
  const w = workflow;
  const target = currentTarget();

  const stateVariant = (
    w.shooterState === 'waiting_angle' || w.shooterState === 'waiting_ball' ? 'waiting' :
    w.shooterState === 'placing_ball' ? 'ready' :
    w.shooterState === 'setting_angle' || w.shooterState === 'ready_to_throw' ? 'active' :
    'done'
  ) as 'waiting' | 'ready' | 'active' | 'done';

  const stateLabels: Record<string, string> = {
    waiting_angle: 'WAITING FOR ANGLE',
    waiting_ball: 'WAITING FOR BALL',
    placing_ball: 'PLACE BALL',
    setting_angle: 'SET ANGLE',
    ready_to_throw: 'READY TO THROW',
    thrown: 'THROWN',
  };

  return (
    <div className="flex flex-col items-center gap-3 p-4 w-full fade-in">
      <div className="flex items-center gap-2">
        <span className="text-xl">🎯</span>
        <h2 className="text-lg font-bold">Shooter</h2>
      </div>

      <StatusBadge variant={stateVariant}>
        {stateLabels[w.shooterState]}
      </StatusBadge>

      {/* Session complete */}
      {w.cyclePhase === 'session_complete' && (
        <div className="bg-success/10 rounded-xl p-4 w-full text-center fade-in">
          <p className="text-success text-xl font-black">🏆 ALL TARGETS COMPLETE</p>
        </div>
      )}

      {/* Angle display — the core info */}
      {w.currentAngle !== null && w.shooterState !== 'waiting_angle' && w.cyclePhase !== 'session_complete' && (
        <div className="bg-surface-2 rounded-2xl p-4 w-full text-center">
          <p className="text-text-dim text-xs uppercase tracking-wider mb-1">Set Catapult To</p>
          <p className="text-6xl font-black tabular-nums text-primary leading-none">
            {w.currentAngle}°
          </p>
          <p className="text-text-dim text-xs mt-2">Target: {target.name} ({target.distance} cm)</p>
        </div>
      )}

      {/* Waiting states */}
      {w.shooterState === 'waiting_angle' && w.cyclePhase !== 'session_complete' && (
        <p className="text-text-dim text-sm text-center">Waiting for angle...</p>
      )}
      {w.shooterState === 'waiting_ball' && (
        <p className="text-warning text-sm text-center">Waiting for Fetcher...</p>
      )}

      {/* Action buttons */}
      <div className="w-full space-y-2">
        {w.shooterState === 'placing_ball' && (
          <ActionButton onClick={shooterPlaceBall} variant="warning" size="lg" pulse>
            ✓ BALL PLACED
          </ActionButton>
        )}
        {w.shooterState === 'setting_angle' && (
          <ActionButton onClick={shooterSetAngle} variant="primary" size="lg" pulse>
            ✓ ANGLE SET TO {w.currentAngle}°
          </ActionButton>
        )}
        {w.shooterState === 'ready_to_throw' && (
          <ActionButton onClick={shooterThrow} variant="danger" size="lg" pulse>
            🚀 THROW!
          </ActionButton>
        )}
        {w.shooterState === 'thrown' && (
          <div className="bg-success/10 rounded-xl p-3 text-center">
            <p className="text-success font-bold">Shot Complete</p>
            <p className="text-text-dim text-xs">Detecting result...</p>
          </div>
        )}
      </div>

      <LiveTimer startTime={w.shooterStartTime} targetSeconds={TIME_TARGETS.shooter} label="Time" />
    </div>
  );
}
