// ============================================================
// MANAGER SCREEN — Real-time operational dashboard
// Monitors: cycle state, role times, bottlenecks, alerts,
// old vs target vs actual comparison
// ============================================================

import { useStore } from '../store/useStore';
import { RoleHeader } from '../components/RoleHeader';
import { StatusBadge } from '../components/StatusBadge';
import { MetricCard } from '../components/MetricCard';
import { ActionButton } from '../components/ActionButton';
import { LiveTimer } from '../components/LiveTimer';
import { TIME_TARGETS, OLD_TIMES } from '../types';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, Legend, Cell,
} from 'recharts';

export function ManagerScreen() {
  const {
    workflow, shots, targets,
    hitRate, avgCycleTime, completedTargets, currentBottleneck,
    fetcherStartFetch, fetcherGiveBall,
  } = useStore();

  const w = workflow;
  const avg = avgCycleTime() / 1000;

  const last5 = shots.slice(-5);
  const roleAvgs = {
    measurer: last5.length ? last5.reduce((a, s) => a + s.measurerTime, 0) / last5.length / 1000 : 0,
    analyst: last5.length ? last5.reduce((a, s) => a + s.analystTime, 0) / last5.length / 1000 : 0,
    shooter: last5.length ? last5.reduce((a, s) => a + s.shooterTime, 0) / last5.length / 1000 : 0,
    fetcher: last5.length ? last5.reduce((a, s) => a + s.fetcherTime, 0) / last5.length / 1000 : 0,
  };

  const comparisonData = [
    { role: 'Measurer', old: OLD_TIMES.measurer, target: TIME_TARGETS.measurer, actual: roleAvgs.measurer || 0 },
    { role: 'Analyst', old: OLD_TIMES.analyst, target: TIME_TARGETS.analyst, actual: roleAvgs.analyst || 0 },
    { role: 'Shooter', old: OLD_TIMES.shooter, target: TIME_TARGETS.shooter, actual: roleAvgs.shooter || 0 },
    { role: 'Fetcher', old: OLD_TIMES.fetcher, target: TIME_TARGETS.fetcher, actual: roleAvgs.fetcher || 0 },
  ];

  const cycleData = shots.map((s, i) => ({
    shot: i + 1,
    cycleTime: s.cycleTime / 1000,
    target: TIME_TARGETS.cycleTime,
  }));

  const alerts: string[] = [];
  if (avg > TIME_TARGETS.cycleTimeGoal && shots.length > 2) {
    alerts.push(`Cycle time (${avg.toFixed(1)}s) exceeds goal of ${TIME_TARGETS.cycleTimeGoal}s`);
  }
  if (roleAvgs.measurer > TIME_TARGETS.measurer * 1.5) {
    alerts.push(`Measurer time (${roleAvgs.measurer.toFixed(1)}s) significantly above target`);
  }
  if (roleAvgs.analyst > TIME_TARGETS.analyst * 1.5) {
    alerts.push(`Analyst time (${roleAvgs.analyst.toFixed(1)}s) significantly above target`);
  }

  return (
    <div className="flex flex-col gap-4 p-4 max-w-5xl mx-auto w-full fade-in">
      <RoleHeader role="Manager" icon="📊" subtitle="Monitor compliance, performance, and bottlenecks" />

      {/* Top KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <MetricCard
          label="Cycle Time"
          value={avg.toFixed(1)}
          unit="s"
          accent={avg <= TIME_TARGETS.cycleTime ? 'success' : avg <= TIME_TARGETS.cycleTimeGoal ? 'warning' : 'danger'}
        />
        <MetricCard label="Hit Rate" value={`${hitRate()}%`} accent={hitRate() >= 50 ? 'success' : 'warning'} />
        <MetricCard label="Targets Done" value={`${completedTargets()}/${targets.length}`} />
        <MetricCard label="Total Shots" value={shots.length} />
        <MetricCard label="Bottleneck" value={currentBottleneck()} accent="warning" small />
      </div>

      {/* Live workflow state — matches swimlane lanes */}
      <div className="bg-surface rounded-2xl p-4">
        <h3 className="text-sm font-semibold text-text-dim uppercase tracking-wider mb-3">Live Workflow State</h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          <div className="text-center p-3 bg-surface-2 rounded-xl">
            <p className="text-xs text-text-dim mb-1">Shooter</p>
            <StatusBadge variant={w.shooterState === 'thrown' ? 'done' : w.shooterState === 'waiting_angle' || w.shooterState === 'waiting_ball' ? 'waiting' : 'active'}>
              {w.shooterState.replace(/_/g, ' ')}
            </StatusBadge>
          </div>
          <div className="text-center p-3 bg-surface-2 rounded-xl">
            <p className="text-xs text-text-dim mb-1">Fetcher</p>
            <StatusBadge variant={w.fetcherState === 'delivered' ? 'done' : w.fetcherState === 'idle' ? 'waiting' : 'active'}>
              {w.fetcherState}
            </StatusBadge>
          </div>
          <div className="text-center p-3 bg-surface-2 rounded-xl">
            <p className="text-xs text-text-dim mb-1">System</p>
            <StatusBadge variant={w.systemState === 'angle_ready' ? 'done' : w.systemState === 'idle' ? 'waiting' : 'active'}>
              {w.systemState.replace(/_/g, ' ')}
            </StatusBadge>
          </div>
          <div className="text-center p-3 bg-surface-2 rounded-xl">
            <p className="text-xs text-text-dim mb-1">Measurer</p>
            <StatusBadge variant={w.measurerState === 'confirmed' ? 'done' : w.measurerState === 'waiting' ? 'waiting' : 'active'}>
              {w.measurerState}
            </StatusBadge>
          </div>
          <div className="text-center p-3 bg-surface-2 rounded-xl">
            <p className="text-xs text-text-dim mb-1">Analyst</p>
            <StatusBadge variant={w.analystState === 'confirmed' ? 'done' : w.analystState === 'waiting' ? 'waiting' : 'active'}>
              {w.analystState.replace(/_/g, ' ')}
            </StatusBadge>
          </div>
        </div>
        <div className="mt-3 flex justify-center">
          <LiveTimer startTime={w.cycleStartTime} targetSeconds={TIME_TARGETS.cycleTime} label="Current Cycle" />
        </div>
      </div>

      {/* Fetcher controls — Manager operates the Fetcher */}
      <div className="bg-surface rounded-2xl p-4">
        <h3 className="text-sm font-semibold text-text-dim uppercase tracking-wider mb-3">🏃 Fetcher Control</h3>
        <div className="flex items-center gap-3">
          <StatusBadge variant={w.fetcherState === 'delivered' ? 'done' : w.fetcherState === 'idle' ? 'waiting' : 'active'}>
            {w.fetcherState === 'idle' ? 'WAITING' :
             w.fetcherState === 'fetching' ? 'FETCHING...' :
             'DELIVERED ✓'}
          </StatusBadge>
          <div className="flex-1">
            {(w.shooterState === 'thrown' || w.cyclePhase === 'measurer_confirm' || w.cyclePhase === 'analyst_confirm') && w.fetcherState === 'idle' && (
              <ActionButton onClick={fetcherStartFetch} variant="warning" size="md" pulse>
                🏃 FETCH BALL
              </ActionButton>
            )}
            {w.fetcherState === 'fetching' && (
              <ActionButton onClick={fetcherGiveBall} variant="success" size="md" pulse>
                ✓ GIVE BALL TO SHOOTER
              </ActionButton>
            )}
          </div>
          <LiveTimer startTime={w.fetcherState === 'delivered' ? null : w.throwTime} targetSeconds={TIME_TARGETS.fetcher} />
        </div>
      </div>

      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="bg-danger/10 border border-danger/30 rounded-2xl p-4 space-y-2">
          <h3 className="text-danger font-semibold text-sm uppercase tracking-wider">Alerts</h3>
          {alerts.map((a, i) => (
            <p key={i} className="text-danger/80 text-sm">{a}</p>
          ))}
        </div>
      )}

      {/* Charts */}
      {shots.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-surface rounded-2xl p-4">
            <h3 className="text-sm font-semibold text-text-dim uppercase tracking-wider mb-3">
              Role Times: Old vs Target vs Actual
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={comparisonData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="role" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} unit="s" />
                <Tooltip contentStyle={{ background: '#1e293b', border: 'none', borderRadius: 8 }} labelStyle={{ color: '#f1f5f9' }} />
                <Legend />
                <Bar dataKey="old" fill="#ef4444" name="Old Process" radius={[4, 4, 0, 0]} />
                <Bar dataKey="target" fill="#3b82f6" name="Target" radius={[4, 4, 0, 0]} />
                <Bar dataKey="actual" name="Actual" radius={[4, 4, 0, 0]}>
                  {comparisonData.map((entry, i) => (
                    <Cell key={i} fill={entry.actual <= entry.target ? '#22c55e' : '#f59e0b'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-surface rounded-2xl p-4">
            <h3 className="text-sm font-semibold text-text-dim uppercase tracking-wider mb-3">
              Cycle Time Evolution
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={cycleData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="shot" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} unit="s" />
                <Tooltip contentStyle={{ background: '#1e293b', border: 'none', borderRadius: 8 }} labelStyle={{ color: '#f1f5f9' }} />
                <Legend />
                <Line type="monotone" dataKey="cycleTime" stroke="#3b82f6" name="Cycle Time" strokeWidth={2} dot={{ fill: '#3b82f6' }} />
                <Line type="monotone" dataKey="target" stroke="#22c55e" name="Target (5.4s)" strokeDasharray="5 5" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Target progress */}
      <div className="bg-surface rounded-2xl p-4">
        <h3 className="text-sm font-semibold text-text-dim uppercase tracking-wider mb-3">Target Progress</h3>
        <div className="flex gap-2 flex-wrap">
          {targets.map((t, i) => (
            <div
              key={t.id}
              className={`px-4 py-2 rounded-xl text-sm font-medium ${
                t.completed ? 'bg-success/20 text-success' :
                i === w.currentTargetIndex ? 'bg-primary/20 text-primary border border-primary/40' :
                'bg-surface-2 text-text-dim'
              }`}
            >
              {t.name} {t.completed ? '✓' : i === w.currentTargetIndex ? '←' : ''}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
