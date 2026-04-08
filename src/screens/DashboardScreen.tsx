// ============================================================
// GLOBAL DASHBOARD — Overview for everyone / projector display
// Shows targets, progress, throughput, alerts, charts
// ============================================================

import { useStore } from '../store/useStore';
import { RoleHeader } from '../components/RoleHeader';
import { MetricCard } from '../components/MetricCard';
import { TIME_TARGETS, OLD_TIMES } from '../types';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
  BarChart, Bar, LineChart, Line,
} from 'recharts';

export function DashboardScreen() {
  const {
    shots, targets, workflow,
    hitRate, avgCycleTime, completedTargets, currentTarget, currentBottleneck,
  } = useStore();

  const target = currentTarget();
  const avg = avgCycleTime() / 1000;
  const hits = shots.filter(s => s.measurerConfirmedHit).length;
  const misses = shots.length - hits;
  const goalMet = avg > 0 && avg <= TIME_TARGETS.cycleTimeGoal;
  const throughput = avg > 0 ? (60 / avg).toFixed(1) : '0';

  // Cycle time data
  const cycleData = shots.map((s, i) => ({
    shot: i + 1,
    time: s.cycleTime / 1000,
    cycleTime: s.cycleTime / 1000,
    target: TIME_TARGETS.cycleTime,
  }));

  // Pie data
  const pieData = [
    { name: 'Hits', value: hits },
    { name: 'Misses', value: misses },
  ];
  const PIE_COLORS = ['#22c55e', '#ef4444'];

  // Improvement metrics
  const improvement = avg > 0 ? ((OLD_TIMES.cycleTime - avg) / OLD_TIMES.cycleTime * 100).toFixed(0) : '—';

  // Role averages (last 5 shots)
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

  // Alerts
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
      <RoleHeader role="Dashboard" icon="📺" subtitle="Global workshop overview" />

      {/* Goal indicator — prominent */}
      <div className={`rounded-2xl p-4 text-center font-bold text-xl ${
        shots.length === 0 ? 'bg-surface-2 text-text-dim' :
        goalMet ? 'bg-success/20 text-success border border-success/30' :
        'bg-warning/20 text-warning border border-warning/30'
      }`}>
        {shots.length === 0
          ? 'No shots yet — start a cycle from the Analyst screen'
          : goalMet
            ? `✓ GOAL MET — Avg cycle time ${avg.toFixed(1)}s ≤ ${TIME_TARGETS.cycleTimeGoal}s`
            : `⏱ Avg ${avg.toFixed(1)}s — Goal: ≤ ${TIME_TARGETS.cycleTimeGoal}s (need ${(avg - TIME_TARGETS.cycleTimeGoal).toFixed(1)}s reduction)`
        }
      </div>

      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="border-2 border-red-400 bg-red-50 rounded-xl p-3 space-y-1">
          <p className="text-red-700 font-black text-xs uppercase">⚠ Alerts</p>
          {alerts.map((a, i) => (
            <p key={i} className="text-red-700 text-xs font-semibold">{a}</p>
          ))}
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        <MetricCard label="Current Target" value={target.name} />
        <MetricCard label="Targets Done" value={`${completedTargets()}/${targets.length}`} accent={completedTargets() === targets.length ? 'success' : 'default'} />
        <MetricCard label="Total Shots" value={shots.length} />
        <MetricCard label="Hit Rate" value={`${hitRate()}%`} accent={hitRate() >= 50 ? 'success' : 'danger'} />
        <MetricCard label="Throughput" value={throughput} unit="shots/min" />
        <MetricCard label="Improvement" value={`${improvement}%`} accent={Number(improvement) > 0 ? 'success' : 'danger'} />
      </div>

      {/* Target progress */}
      <div className="bg-surface rounded-2xl p-4">
        <h3 className="text-sm font-semibold text-text-dim uppercase tracking-wider mb-3">Targets</h3>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
          {targets.map((t, i) => {
            const tShots = shots.filter(s => s.targetId === t.id);
            const tHits = tShots.filter(s => s.measurerConfirmedHit).length;
            return (
              <div
                key={t.id}
                className={`p-3 rounded-xl ${
                  t.completed ? 'bg-success/10 border border-success/30' :
                  i === workflow.currentTargetIndex ? 'bg-primary/10 border border-primary/40' :
                  'bg-surface-2'
                }`}
              >
                <p className="font-semibold text-sm">{t.name}</p>
                <p className="text-text-dim text-xs">{t.distance} cm</p>
                <p className="text-xs mt-1 tabular-nums">
                  {tShots.length} shots • {tHits} hits
                </p>
                {t.completed && <p className="text-success text-xs font-bold mt-1">✓ Complete</p>}
                {i === workflow.currentTargetIndex && !t.completed && (
                  <p className="text-primary text-xs font-bold mt-1">← Active</p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Charts */}
      {shots.length > 0 && (
        <div className="space-y-4">
          {/* Role Times vs Target */}
          <div className="bg-surface rounded-2xl p-4">
            <h3 className="text-sm font-semibold text-text-dim uppercase tracking-wider mb-3">Role Times vs Target</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={comparisonData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="role" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} unit="s" />
                <Tooltip contentStyle={{ background: '#1e293b', border: 'none', borderRadius: 8 }} />
                <Legend />
                <Bar dataKey="old" fill="#ef4444" name="Old" radius={[4,4,0,0]} />
                <Bar dataKey="target" fill="#3b82f6" name="Target" radius={[4,4,0,0]} />
                <Bar dataKey="actual" name="Actual" radius={[4,4,0,0]}>
                  {comparisonData.map((entry, i) => (
                    <Cell key={i} fill={entry.actual <= entry.target ? '#16a34a' : '#f59e0b'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Cycle time trend */}
            <div className="bg-surface rounded-2xl p-4 lg:col-span-2">
              <h3 className="text-sm font-semibold text-text-dim uppercase tracking-wider mb-3">Cycle Time Evolution</h3>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={cycleData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="shot" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} unit="s" />
                  <Tooltip contentStyle={{ background: '#1e293b', border: 'none', borderRadius: 8 }} />
                  <Legend />
                  <Line type="monotone" dataKey="cycleTime" stroke="#2563eb" name="Cycle Time" strokeWidth={2} dot={{ fill: '#2563eb' }} />
                  <Line type="monotone" dataKey="target" stroke="#16a34a" name="Target 5.4s" strokeDasharray="5 5" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Hit/Miss pie */}
            <div className="bg-surface rounded-2xl p-4">
              <h3 className="text-sm font-semibold text-text-dim uppercase tracking-wider mb-3">Hit/Miss Ratio</h3>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" label>
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i]} />
                    ))}
                  </Pie>
                  <Legend />
                  <Tooltip contentStyle={{ background: '#1e293b', border: 'none', borderRadius: 8 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
