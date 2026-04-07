// ============================================================
// APP SHELL — Layout: Manager on top, Shooter+Measurer below,
// then Analyst at the bottom. Fetcher is inside Manager.
// Dashboard is the only separate view.
// ============================================================

import { useState } from 'react';
import { AnalystScreen } from './screens/AnalystScreen';
import { ShooterScreen } from './screens/ShooterScreen';
import { MeasurerScreen } from './screens/MeasurerScreen';
import { ManagerScreen } from './screens/ManagerScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { useStore } from './store/useStore';

type View = 'main' | 'dashboard';

function App() {
  const [view, setView] = useState<View>('main');
  const resetSession = useStore(s => s.resetSession);
  const stopSession = useStore(s => s.stopSession);
  const shots = useStore(s => s.shots);
  const cycleCount = useStore(s => s.cycleCount);
  const cyclePhase = useStore(s => s.workflow.cyclePhase);
  const isStopped = cyclePhase === 'session_complete';

  return (
    <div className="min-h-screen flex flex-col bg-bg">
      {/* Top nav bar */}
      <nav className="bg-surface border-b border-surface-2 px-3 py-1.5 flex items-center gap-2 shrink-0">
        <div className="flex items-center gap-2 mr-3">
          <span className="text-lg">🏗️</span>
          <span className="font-bold text-sm tracking-tight hidden sm:inline">Kaizen Workshop</span>
        </div>

        <div className="flex gap-1 flex-1">
          <button
            onClick={() => setView('main')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
              view === 'main' ? 'bg-primary text-white' : 'text-text-dim hover:bg-surface-2 hover:text-text'
            }`}
          >
            <span>⚙️</span> <span>Operations</span>
          </button>
          <button
            onClick={() => setView('dashboard')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
              view === 'dashboard' ? 'bg-primary text-white' : 'text-text-dim hover:bg-surface-2 hover:text-text'
            }`}
          >
            <span>📺</span> <span>Dashboard</span>
          </button>
        </div>

        <div className="flex items-center gap-2 ml-2 shrink-0">
          <span className="text-xs text-text-dim tabular-nums hidden md:inline">
            Cycle #{cycleCount} • {shots.length} shots
          </span>
          {!isStopped && (
            <button
              onClick={stopSession}
              className="text-xs font-medium bg-warning/20 text-warning hover:bg-warning/30 px-3 py-1.5 rounded-lg cursor-pointer transition-colors"
              title="Stop session"
            >
              ⏹ Stop
            </button>
          )}
          <button
            onClick={resetSession}
            className="text-xs font-medium bg-danger/20 text-danger hover:bg-danger/30 px-3 py-1.5 rounded-lg cursor-pointer transition-colors"
            title="Reset session"
          >
            ↺ Reset
          </button>
        </div>
      </nav>

      {/* Content */}
      <main className="flex-1 overflow-y-auto">
        {view === 'dashboard' ? (
          <DashboardScreen />
        ) : (
          <div className="p-3 grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
            {/* Left column: Shooter, Measurer, Analyst stacked */}
            <div className="space-y-3">
              <div className="bg-surface/50 rounded-2xl border border-surface-2 overflow-hidden">
                <ShooterScreen />
              </div>
              <div className="bg-surface/50 rounded-2xl border border-surface-2 overflow-hidden">
                <MeasurerScreen />
              </div>
              <div className="bg-surface/50 rounded-2xl border border-surface-2 overflow-hidden">
                <AnalystScreen />
              </div>
            </div>

            {/* Right column: Manager */}
            <div className="bg-surface/50 rounded-2xl border border-surface-2 overflow-hidden">
              <ManagerScreen />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
