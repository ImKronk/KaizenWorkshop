// ============================================================
// MANAGER SCREEN — Operational controls only
// KPIs, workflow state, fetcher controls
// ============================================================

import { useStore } from '../store/useStore';
import { LiveTimer } from '../components/LiveTimer';
import { TIME_TARGETS } from '../types';

export function ManagerScreen() {
  const {
    workflow, targets,
    hitRate, avgCycleTime, completedTargets, currentBottleneck,
    fetcherStartFetch, fetcherGiveBall,
  } = useStore();

  const w = workflow;
  const avg = avgCycleTime() / 1000;

  return (
    <div className="flex flex-col gap-3 p-3 w-full bg-white text-gray-900 border-2 border-black rounded-2xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b-2 border-black pb-2">
        <div className="flex items-center gap-2">
          <span className="text-xl">📊</span>
          <p className="font-black text-base text-gray-900">Manager</p>
        </div>
        <LiveTimer startTime={w.cycleStartTime} targetSeconds={TIME_TARGETS.cycleTime} label="Cycle" />
      </div>

      {/* KPIs — single row */}
      <div className="grid grid-cols-4 gap-2">
        {[
          { label: 'Cycle Time', value: avg > 0 ? `${avg.toFixed(1)}s` : '—', color: avg > 0 && avg <= TIME_TARGETS.cycleTimeGoal ? 'text-green-700' : 'text-red-700' },
          { label: 'Hit Rate', value: `${hitRate()}%`, color: hitRate() >= 50 ? 'text-green-700' : 'text-red-700' },
          { label: 'Targets', value: `${completedTargets()}/${targets.length}`, color: 'text-blue-700' },
          { label: 'Bottleneck', value: currentBottleneck(), color: 'text-orange-600' },
        ].map(k => (
          <div key={k.label} className="border border-gray-200 rounded-lg px-2 py-1 text-center">
            <p className="text-gray-500 text-[10px] font-bold uppercase">{k.label}</p>
            <p className={`text-base font-black ${k.color}`}>{k.value}</p>
          </div>
        ))}
      </div>

      {/* Workflow + Fetcher side by side */}
      <div className="grid grid-cols-2 gap-2">
        {/* Workflow state */}
        <div className="border border-gray-200 rounded-lg p-2">
          <p className="text-gray-500 text-[10px] font-bold uppercase tracking-wider mb-1">Workflow</p>
          <div className="grid grid-cols-2 gap-1">
            {[
              { role: 'Shooter', state: w.shooterState.replace(/_/g, ' '), done: w.shooterState === 'thrown', active: !['waiting_angle','waiting_ball'].includes(w.shooterState) },
              { role: 'Fetcher', state: w.fetcherState, done: w.fetcherState === 'delivered', active: w.fetcherState === 'fetching' },
              { role: 'Measurer', state: w.measurerState, done: w.measurerState === 'confirmed', active: w.measurerState === 'confirming_hit' },
              { role: 'Analyst', state: w.analystState.replace(/_/g, ' '), done: w.analystState === 'confirmed', active: w.analystState === 'confirming_angle' },
            ].map(r => (
              <div key={r.role} className={`rounded px-1.5 py-1 border ${r.done ? 'border-green-500 bg-green-50' : r.active ? 'border-blue-500 bg-blue-50' : 'border-gray-200 bg-gray-50'}`}>
                <p className="text-[10px] font-black text-gray-600">{r.role}</p>
                <p className={`text-[10px] font-semibold capitalize ${r.done ? 'text-green-700' : r.active ? 'text-blue-700' : 'text-gray-400'}`}>{r.state}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Fetcher controls */}
        <div className="border border-gray-200 rounded-lg p-2">
          <div className="flex items-center justify-between mb-1">
            <p className="text-gray-500 text-[10px] font-bold uppercase tracking-wider">🏃 Fetcher</p>
            <LiveTimer startTime={w.fetcherState === 'delivered' ? null : w.throwTime} targetSeconds={TIME_TARGETS.fetcher} />
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {(() => {
              const canFetch = w.fetcherState === 'idle' && w.cyclePhase !== 'idle' && w.cyclePhase !== 'session_complete';
              const fetched = w.fetcherState !== 'idle';
              return (
                <button onClick={canFetch ? fetcherStartFetch : undefined} disabled={!canFetch && !fetched}
                  className={`flex flex-col items-center justify-center gap-0.5 py-2 rounded-lg font-black text-[10px] border transition-all
                    ${canFetch ? 'bg-orange-500 text-white border-orange-700 cursor-pointer shadow-md' : fetched ? 'bg-green-100 text-green-800 border-green-500 cursor-default' : 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'}`}>
                  <span className="text-sm">{fetched ? '✓' : '🏃'}</span>
                  <span>FETCH</span>
                </button>
              );
            })()}
            {(() => {
              const canGive = w.fetcherState === 'fetching';
              const given = w.fetcherState === 'delivered';
              return (
                <button onClick={canGive ? fetcherGiveBall : undefined} disabled={!canGive && !given}
                  className={`flex flex-col items-center justify-center gap-0.5 py-2 rounded-lg font-black text-[10px] border transition-all
                    ${canGive ? 'bg-green-600 text-white border-green-800 cursor-pointer shadow-md' : given ? 'bg-green-100 text-green-800 border-green-500 cursor-default' : 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'}`}>
                  <span className="text-sm">{given ? '✓' : '🤝'}</span>
                  <span>GIVE</span>
                </button>
              );
            })()}
          </div>
        </div>
      </div>
    </div>
  );
}
