// ============================================================
// ANALYST SCREEN — Matches diagram:
// CONFIRM ANGLE? → YES / NO → ADJUST ANGLE
// Analyst validates or adjusts the System's calculated angle.
// When confirmed, angle is displayed to Shooter → cycle ends.
// ============================================================

import { useState, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { RoleHeader } from '../components/RoleHeader';
import { StatusBadge } from '../components/StatusBadge';
import { MetricCard } from '../components/MetricCard';
import { ActionButton } from '../components/ActionButton';
import { LiveTimer } from '../components/LiveTimer';
import { TIME_TARGETS } from '../types';

export function AnalystScreen() {
  const {
    workflow, shots, currentTarget, hitRate, avgCycleTime,
    analystConfirmAngle, analystAdjustAngle, startFirstCycle, cycleCount,
  } = useStore();

  const target = currentTarget();
  const w = workflow;

  // Manual angle adjustment state
  const [adjustedAngle, setAdjustedAngle] = useState<number>(45);
  const [showAdjust, setShowAdjust] = useState(false);

  // Sync adjustment slider with system suggestion
  useEffect(() => {
    if (w.systemSuggestedAngle !== null) {
      setAdjustedAngle(w.systemSuggestedAngle);
      setShowAdjust(false);
    }
  }, [w.systemSuggestedAngle]);

  const isIdle = w.cyclePhase === 'idle';
  const isSessionComplete = w.cyclePhase === 'session_complete';
  const recentShots = shots.slice(-8);

  return (
    <div className="flex flex-col gap-4 p-4 max-w-4xl mx-auto w-full fade-in">
      <RoleHeader role="Analyst" icon="🧠" subtitle="Confirm or adjust system-calculated angle" />

      {/* Top KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricCard label="Target" value={target.name} />
        <MetricCard label="Cycle" value={`#${cycleCount}`} />
        <MetricCard label="Hit Rate" value={`${hitRate()}%`} accent={hitRate() >= 60 ? 'success' : 'warning'} />
        <MetricCard
          label="Avg Cycle"
          value={(avgCycleTime() / 1000).toFixed(1)}
          unit="s"
          accent={avgCycleTime() / 1000 <= TIME_TARGETS.cycleTime ? 'success' : 'warning'}
        />
      </div>

      {/* Role states — see what everyone is doing */}
      <div className="flex flex-wrap gap-2">
        <StatusBadge variant={
          w.shooterState === 'thrown' ? 'done' :
          w.shooterState === 'ready_to_throw' ? 'active' :
          w.shooterState === 'waiting_angle' || w.shooterState === 'waiting_ball' ? 'waiting' : 'ready'
        }>
          Shooter: {w.shooterState.replace(/_/g, ' ')}
        </StatusBadge>
        <StatusBadge variant={
          w.measurerState === 'confirmed' ? 'done' :
          w.measurerState === 'confirming_hit' || w.measurerState === 'adjusting' ? 'active' : 'waiting'
        }>
          Measurer: {w.measurerState}
        </StatusBadge>
        <StatusBadge variant={
          w.fetcherState === 'delivered' ? 'done' :
          w.fetcherState === 'fetching' ? 'active' : 'waiting'
        }>
          Fetcher: {w.fetcherState}
        </StatusBadge>
        <StatusBadge variant={
          w.systemState === 'angle_ready' ? 'done' :
          w.systemState === 'idle' ? 'waiting' : 'active'
        }>
          System: {w.systemState.replace(/_/g, ' ')}
        </StatusBadge>
      </div>

      {/* Main action area */}
      <div className="bg-surface rounded-2xl p-5 space-y-4">

        {/* SESSION COMPLETE — All targets hit */}
        {isSessionComplete && (
          <div className="text-center py-8 space-y-4 fade-in">
            <p className="text-5xl">🏆</p>
            <h2 className="text-3xl font-black text-success">ALL TARGETS COMPLETE</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-left">
              <MetricCard label="Total Shots" value={shots.length} />
              <MetricCard label="Hit Rate" value={`${hitRate()}%`} accent="success" />
              <MetricCard
                label="Avg Cycle Time"
                value={(avgCycleTime() / 1000).toFixed(1)}
                unit="s"
                accent={avgCycleTime() / 1000 <= 6 ? 'success' : 'warning'}
              />
              <MetricCard label="Cycles" value={cycleCount} />
            </div>
            <ActionButton onClick={() => useStore.getState().resetSession()} variant="primary" size="lg">
              RESET &amp; START NEW SESSION
            </ActionButton>
          </div>
        )}

        {/* IDLE — Start first cycle */}
        {isIdle && (
          <div className="text-center py-6">
            <ActionButton onClick={startFirstCycle} variant="success" size="xl">
              {cycleCount === 0 ? 'START FIRST CYCLE' : 'START NEW CYCLE'}
            </ActionButton>
          </div>
        )}

        {/* Waiting for system/measurer to finish */}
        {w.analystState === 'waiting' && !isIdle && !isSessionComplete && (
          <div className="text-center py-8">
            <p className="text-text-dim text-lg">
              {w.cyclePhase === 'shooter_loading' ? 'Shooter preparing...' :
               w.cyclePhase === 'thrown' ? 'System detecting hit...' :
               w.cyclePhase === 'measurer_confirm' ? 'Measurer confirming hit...' :
               'Processing...'}
            </p>
            <div className="mt-3">
              <LiveTimer startTime={w.cycleStartTime} label="Cycle" />
            </div>
          </div>
        )}

        {/* CONFIRM ANGLE? — The core Analyst decision */}
        {w.analystState === 'confirming_angle' && (
          <div className="fade-in space-y-4">
            {/* Hit/miss result from Measurer */}
            <div className={`text-center py-3 rounded-xl text-xl font-bold ${
              w.measurerConfirmedHit ? 'bg-success/20 text-success' : 'bg-danger/20 text-danger'
            }`}>
              {w.measurerConfirmedHit ? '✓ HIT — Target advancing' : '✗ MISS — Same target, adjusting angle'}
            </div>

            {/* System suggested angle */}
            <div className="text-center">
              <p className="text-text-dim text-sm uppercase tracking-wider">System Calculated Angle</p>
              <p className="text-6xl font-black tabular-nums text-primary mt-1">
                {w.systemSuggestedAngle}°
              </p>
              <p className="text-text-dim text-sm mt-1">
                For target: {target.name} ({target.distance} cm)
              </p>
            </div>

            {!showAdjust ? (
              /* CONFIRM ANGLE? → YES / NO */
              <div className="space-y-3">
                <ActionButton onClick={analystConfirmAngle} variant="success" size="xl" pulse>
                  ✓ CONFIRM ANGLE {w.systemSuggestedAngle}° → SEND TO SHOOTER
                </ActionButton>
                <button
                  onClick={() => setShowAdjust(true)}
                  className="w-full py-3 text-warning hover:text-amber-400 text-lg font-semibold
                           bg-warning/10 hover:bg-warning/20 rounded-xl transition-colors cursor-pointer"
                >
                  ✎ ADJUST ANGLE
                </button>
              </div>
            ) : (
              /* ADJUST ANGLE — manual fine-tuning */
              <div className="space-y-3 fade-in">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setAdjustedAngle(Math.max(15, adjustedAngle - 5))}
                    className="bg-surface-2 hover:bg-surface-3 rounded-xl w-14 h-14 text-2xl font-bold transition-colors cursor-pointer"
                  >−5</button>
                  <button
                    onClick={() => setAdjustedAngle(Math.max(15, adjustedAngle - 1))}
                    className="bg-surface-2 hover:bg-surface-3 rounded-xl w-14 h-14 text-xl font-bold transition-colors cursor-pointer"
                  >−1</button>
                  <div className="flex-1 text-center">
                    <p className="text-5xl font-bold tabular-nums">{adjustedAngle}°</p>
                    <p className="text-text-dim text-xs">Adjusted angle</p>
                  </div>
                  <button
                    onClick={() => setAdjustedAngle(Math.min(85, adjustedAngle + 1))}
                    className="bg-surface-2 hover:bg-surface-3 rounded-xl w-14 h-14 text-xl font-bold transition-colors cursor-pointer"
                  >+1</button>
                  <button
                    onClick={() => setAdjustedAngle(Math.min(85, adjustedAngle + 5))}
                    className="bg-surface-2 hover:bg-surface-3 rounded-xl w-14 h-14 text-2xl font-bold transition-colors cursor-pointer"
                  >+5</button>
                </div>
                <ActionButton onClick={() => analystAdjustAngle(adjustedAngle)} variant="warning" size="xl">
                  SEND ADJUSTED {adjustedAngle}° → SHOOTER
                </ActionButton>
                <button
                  onClick={() => setShowAdjust(false)}
                  className="w-full text-text-dim text-sm underline cursor-pointer hover:text-text"
                >
                  Cancel — use system angle
                </button>
              </div>
            )}

            <LiveTimer startTime={w.analystStartTime} targetSeconds={TIME_TARGETS.analyst} label="Analyst Time" />
          </div>
        )}

        {/* Confirmed — angle sent, cycle transitions to Shooter */}
        {w.analystState === 'confirmed' && (
          <div className="text-center py-6 space-y-3 fade-in">
            <p className="text-success text-xl font-semibold">✓ Angle {w.currentAngle}° sent to Shooter</p>
            <p className="text-text-dim">New cycle started — Shooter reading angle</p>
          </div>
        )}
      </div>

      {/* Shot history */}
      {recentShots.length > 0 && (
        <div className="bg-surface rounded-2xl p-4">
          <h3 className="text-sm font-semibold text-text-dim uppercase tracking-wider mb-3">Shot History</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-text-dim text-xs border-b border-surface-2">
                  <th className="py-2 text-left">#</th>
                  <th className="py-2 text-left">Target</th>
                  <th className="py-2 text-right">Angle</th>
                  <th className="py-2 text-right">Landing</th>
                  <th className="py-2 text-center">Result</th>
                  <th className="py-2 text-right">Cycle</th>
                </tr>
              </thead>
              <tbody>
                {recentShots.map(s => (
                  <tr key={s.id} className="border-b border-surface-2/50">
                    <td className="py-2 tabular-nums">{s.id}</td>
                    <td className="py-2">{s.targetName}</td>
                    <td className="py-2 text-right tabular-nums">
                      {s.analystConfirmedAngle}°
                      {s.analystAdjusted && <span className="text-warning text-xs ml-1">adj</span>}
                    </td>
                    <td className="py-2 text-right tabular-nums">{s.landingPosition} cm</td>
                    <td className="py-2 text-center">
                      <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                        s.measurerConfirmedHit ? 'bg-success/20 text-success' : 'bg-danger/20 text-danger'
                      }`}>
                        {s.measurerConfirmedHit ? 'HIT' : 'MISS'}
                      </span>
                    </td>
                    <td className="py-2 text-right tabular-nums">{(s.cycleTime / 1000).toFixed(1)}s</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
