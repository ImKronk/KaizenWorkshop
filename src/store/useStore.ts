// ============================================================
// GLOBAL STATE STORE — Follows swimlane diagram exactly
//
// Cycle flow:
// 1. SHOOTER: read angle → (+wait ball) → place ball → set angle → throw
// 2. Parallel: FETCHER fetches | SYSTEM detects hit
// 3. SYSTEM: detect hit → process result → target hit?
// 4. MEASURER: confirm hit? → adjust hit if needed
// 5. SYSTEM: calculate reference angle → display
// 6. ANALYST: confirm angle? → adjust if needed
// 7. Angle displayed to SHOOTER → cycle complete → restart
// ============================================================

import { create } from 'zustand';
import type { Target, Shot, WorkflowState, CyclePhase } from '../types';
import { suggestAngle, checkHit, simulateLanding } from '../utils/angle';

const INITIAL_TARGETS: Target[] = [
  { id: 1, name: 'T1 — Close', distance: 50, tolerance: 8, completed: false },
  { id: 2, name: 'T2 — Medium', distance: 80, tolerance: 7, completed: false },
  { id: 3, name: 'T3 — Far', distance: 120, tolerance: 6, completed: false },
  { id: 4, name: 'T4 — Long', distance: 160, tolerance: 5, completed: false },
  { id: 5, name: 'T5 — Max', distance: 200, tolerance: 5, completed: false },
];

const initialWorkflow: WorkflowState = {
  cyclePhase: 'idle',
  shooterState: 'waiting_angle',
  fetcherState: 'idle',
  systemState: 'idle',
  measurerState: 'waiting',
  analystState: 'waiting',
  currentTargetIndex: 0,
  currentAngle: null,
  systemDetectedHit: null,
  systemLandingPosition: null,
  measurerConfirmedHit: null,
  systemSuggestedAngle: null,
  analystFinalAngle: null,
  cycleStartTime: null,
  shooterStartTime: null,
  throwTime: null,
  fetcherStartTime: null,
  systemStartTime: null,
  measurerStartTime: null,
  analystStartTime: null,
};

interface AppState {
  targets: Target[];
  shots: Shot[];
  workflow: WorkflowState;
  cycleCount: number;
  sessionStartTime: number;

  // Derived
  currentTarget: () => Target;
  completedTargets: () => number;
  hitRate: () => number;
  avgCycleTime: () => number;
  currentBottleneck: () => string;

  // === ACTIONS MATCHING DIAGRAM ===

  // START: Begin first cycle (system suggests initial angle)
  startFirstCycle: () => void;

  // SHOOTER actions: place ball → set angle → throw
  shooterPlaceBall: () => void;
  shooterSetAngle: () => void;
  shooterThrow: () => void;

  // FETCHER actions: fetch ball → give ball (parallel with system)
  fetcherStartFetch: () => void;
  fetcherGiveBall: () => void;

  // SYSTEM: auto-detect hit after throw (called automatically)
  systemDetectHit: () => void;

  // MEASURER: confirm hit? → adjust hit
  measurerConfirmHit: (confirmed: boolean) => void;
  measurerAdjustHit: () => void;

  // ANALYST: confirm angle? → adjust angle
  analystConfirmAngle: () => void;
  analystAdjustAngle: (newAngle: number) => void;

  // CYCLE END: angle displayed to shooter → new cycle ready
  // This happens automatically when analyst confirms

  // Internal helpers (used by other actions)
  _proceedToAngleCalculation: () => void;
  _recordShotAndCompleteCycle: (finalAngle: number, adjusted: boolean, now: number) => void;

  stopSession: () => void;
  resetSession: () => void;
}

export const useStore = create<AppState>((set, get) => ({
  targets: INITIAL_TARGETS,
  shots: [],
  workflow: { ...initialWorkflow },
  cycleCount: 0,
  sessionStartTime: Date.now(),

  currentTarget: () => {
    const { targets, workflow } = get();
    return targets[workflow.currentTargetIndex] || targets[targets.length - 1];
  },
  completedTargets: () => get().targets.filter(t => t.completed).length,
  hitRate: () => {
    const { shots } = get();
    if (shots.length === 0) return 0;
    return Math.round((shots.filter(s => s.measurerConfirmedHit).length / shots.length) * 100);
  },
  avgCycleTime: () => {
    const { shots } = get();
    if (shots.length === 0) return 0;
    return shots.reduce((acc, s) => acc + s.cycleTime, 0) / shots.length;
  },
  currentBottleneck: () => {
    const { shots } = get();
    if (shots.length === 0) return 'N/A';
    const last5 = shots.slice(-5);
    const avgs = {
      Measurer: last5.reduce((a, s) => a + s.measurerTime, 0) / last5.length,
      Analyst: last5.reduce((a, s) => a + s.analystTime, 0) / last5.length,
      Shooter: last5.reduce((a, s) => a + s.shooterTime, 0) / last5.length,
      Fetcher: last5.reduce((a, s) => a + s.fetcherTime, 0) / last5.length,
    };
    return Object.entries(avgs).sort((a, b) => b[1] - a[1])[0][0];
  },

  // ============================================================
  // START FIRST CYCLE
  // System calculates initial angle → displays to Shooter
  // ============================================================
  startFirstCycle: () => {
    const state = get();
    const target = state.currentTarget();
    const angle = suggestAngle(target, state.shots);
    const now = Date.now();
    set(s => ({
      cycleCount: s.cycleCount + 1,
      workflow: {
        ...initialWorkflow,
        cyclePhase: 'shooter_loading' as CyclePhase,
        currentTargetIndex: s.workflow.currentTargetIndex,
        currentAngle: angle,
        systemSuggestedAngle: angle,
        // Shooter sees angle → ready to work
        shooterState: 'placing_ball',
        fetcherState: 'delivered', // First cycle: ball is already available
        cycleStartTime: now,
        shooterStartTime: now,
      },
    }));
  },

  // ============================================================
  // SHOOTER: PLACE BALL → SET ANGLE → THROW
  // Diagram: READ ANGLE → (+) → PLACE BALL → SET ANGLE → THROW
  // ============================================================
  shooterPlaceBall: () => {
    set(s => ({
      workflow: { ...s.workflow, shooterState: 'setting_angle' },
    }));
  },

  shooterSetAngle: () => {
    set(s => ({
      workflow: { ...s.workflow, shooterState: 'ready_to_throw' },
    }));
  },

  shooterThrow: () => {
    const now = Date.now();
    set(s => ({
      workflow: {
        ...s.workflow,
        shooterState: 'thrown',
        cyclePhase: 'thrown' as CyclePhase,
        throwTime: now,
        // Parallel paths start: Fetcher + System
        fetcherState: 'idle',  // Ready to start fetching
        systemState: 'detecting_hit',
        systemStartTime: now,
      },
    }));

    // System auto-detects after brief delay (simulates sensor)
    setTimeout(() => get().systemDetectHit(), 600);
  },

  // ============================================================
  // FETCHER: FETCH BALL → GIVE BALL (parallel with System path)
  // ============================================================
  fetcherStartFetch: () => {
    set(s => ({
      workflow: {
        ...s.workflow,
        fetcherState: 'fetching',
        fetcherStartTime: Date.now(),
      },
    }));
  },

  fetcherGiveBall: () => {
    set(s => {
      const w = s.workflow;
      const wasWaiting = w.cyclePhase === 'waiting_fetcher';
      return {
        workflow: {
          ...w,
          fetcherState: 'delivered',
          // If Shooter is waiting for ball, unblock them now
          shooterState: w.shooterState === 'waiting_ball' ? 'placing_ball' : w.shooterState,
          // If cycle was waiting on Fetcher, transition to shooter_loading
          cyclePhase: wasWaiting ? 'shooter_loading' as CyclePhase : w.cyclePhase,
          shooterStartTime: wasWaiting ? Date.now() : w.shooterStartTime,
        },
      };
    });
  },

  // ============================================================
  // SYSTEM: DETECT HIT → PROCESS RESULT → TARGET HIT?
  // Automatic — simulates sensor + processing
  // ============================================================
  systemDetectHit: () => {
    const state = get();
    const target = state.currentTarget();
    const angle = state.workflow.currentAngle || 45;
    const landing = simulateLanding(angle, target);
    const isHit = checkHit(target, landing);

    set(s => ({
      workflow: {
        ...s.workflow,
        systemState: 'awaiting_measurer',
        systemDetectedHit: isHit,
        systemLandingPosition: landing,
        // Measurer now needs to confirm
        measurerState: 'confirming_hit',
        measurerStartTime: Date.now(),
        cyclePhase: 'measurer_confirm' as CyclePhase,
      },
    }));
  },

  // ============================================================
  // MEASURER: Did it hit? YES (true) or NO (false)
  // Measurer directly reports the result — no system assumption.
  // ============================================================
  measurerConfirmHit: (isHit: boolean) => {
    set(s => ({
      workflow: {
        ...s.workflow,
        measurerState: 'confirmed',
        measurerConfirmedHit: isHit,
      },
    }));
    get()._proceedToAngleCalculation();
  },

  measurerAdjustHit: () => {
    // No longer needed — kept for interface compatibility
  },

  // Internal: System calculates reference angle after measurer confirms
  _proceedToAngleCalculation: () => {
    const state = get();
    const confirmedHit = state.workflow.measurerConfirmedHit;
    let nextTargetIndex = state.workflow.currentTargetIndex;
    const newTargets = [...state.targets];

    // TARGET HIT? → YES: PROCESS NEW TARGET
    if (confirmedHit) {
      newTargets[nextTargetIndex] = { ...newTargets[nextTargetIndex], completed: true };
      // Check if ALL targets are done → session complete
      const allDone = newTargets.every(t => t.completed);
      if (allDone) {
        // Record the final shot before ending
        const now = Date.now();
        const w = state.workflow;
        const finalTarget = newTargets[nextTargetIndex];
        const finalShot: Shot = {
          id: state.shots.length + 1,
          cycleNumber: state.cycleCount,
          targetId: finalTarget.id,
          targetName: finalTarget.name,
          detectedHit: w.systemDetectedHit || false,
          landingPosition: w.systemLandingPosition || 0,
          measurerConfirmedHit: true,
          measurerAdjusted: w.measurerConfirmedHit !== w.systemDetectedHit,
          systemSuggestedAngle: 0,
          analystConfirmedAngle: 0,
          analystAdjusted: false,
          timestamp: now,
          shooterTime: w.throwTime && w.shooterStartTime ? w.throwTime - w.shooterStartTime : 1900,
          fetcherTime: w.fetcherStartTime ? (now - w.fetcherStartTime) : 2900,
          systemTime: w.systemStartTime && w.measurerStartTime ? w.measurerStartTime - w.systemStartTime : 1000,
          measurerTime: w.measurerStartTime ? now - w.measurerStartTime : 1500,
          analystTime: 0,
          cycleTime: w.cycleStartTime ? now - w.cycleStartTime : 5400,
        };
        set(s => ({
          targets: newTargets,
          shots: [...s.shots, finalShot],
          workflow: {
            ...s.workflow,
            cyclePhase: 'session_complete' as CyclePhase,
            systemState: 'idle',
            measurerState: 'waiting',
            analystState: 'waiting',
            shooterState: 'waiting_angle',
            measurerConfirmedHit: true,
            // Clear all timestamps so timers stop
            cycleStartTime: null,
            shooterStartTime: null,
            throwTime: null,
            fetcherStartTime: null,
            systemStartTime: null,
            measurerStartTime: null,
            analystStartTime: null,
          },
        }));
        return;
      }
      if (nextTargetIndex < newTargets.length - 1) {
        nextTargetIndex++;
      }
    }

    // CALCULATE REFERENCE ANGLE
    const nextTarget = newTargets[nextTargetIndex];
    const angle = confirmedHit
      ? suggestAngle(nextTarget, state.shots)
      : suggestAngle(nextTarget, state.shots);

    set(s => ({
      targets: newTargets,
      workflow: {
        ...s.workflow,
        currentTargetIndex: nextTargetIndex,
        systemState: 'angle_ready',
        systemSuggestedAngle: angle,
        // DISPLAY ANGLE → Analyst confirms
        analystState: 'confirming_angle',
        analystStartTime: Date.now(),
        cyclePhase: 'analyst_confirm' as CyclePhase,
      },
    }));
  },

  // ============================================================
  // ANALYST: CONFIRM ANGLE? → ADJUST ANGLE
  // Validates or adjusts the system's suggested angle
  // ============================================================
  analystConfirmAngle: () => {
    const state = get();
    const now = Date.now();
    const w = state.workflow;
    const angle = w.systemSuggestedAngle!;

    // Record shot and complete cycle
    get()._recordShotAndCompleteCycle(angle, false, now);
  },

  analystAdjustAngle: (newAngle: number) => {
    const now = Date.now();
    get()._recordShotAndCompleteCycle(newAngle, true, now);
  },

  // Internal: record shot, complete cycle, display angle to shooter
  _recordShotAndCompleteCycle: (finalAngle: number, adjusted: boolean, now: number) => {
    set(state => {
      const w = state.workflow;
      const target = state.targets[
        w.measurerConfirmedHit
          ? Math.max(0, w.currentTargetIndex - 1)  // Was advanced
          : w.currentTargetIndex
      ] || state.currentTarget();

      const shot: Shot = {
        id: state.shots.length + 1,
        cycleNumber: state.cycleCount,
        targetId: target.id,
        targetName: target.name,
        detectedHit: w.systemDetectedHit || false,
        landingPosition: w.systemLandingPosition || 0,
        measurerConfirmedHit: w.measurerConfirmedHit || false,
        measurerAdjusted: w.measurerConfirmedHit !== w.systemDetectedHit,
        systemSuggestedAngle: w.systemSuggestedAngle || finalAngle,
        analystConfirmedAngle: finalAngle,
        analystAdjusted: adjusted,
        timestamp: now,
        shooterTime: w.throwTime && w.shooterStartTime ? w.throwTime - w.shooterStartTime : 1900,
        fetcherTime: w.fetcherStartTime ? (now - w.fetcherStartTime) : 2900,
        systemTime: w.systemStartTime && w.measurerStartTime ? w.measurerStartTime - w.systemStartTime : 1000,
        measurerTime: w.measurerStartTime && w.analystStartTime ? w.analystStartTime - w.measurerStartTime : 1500,
        analystTime: w.analystStartTime ? now - w.analystStartTime : 2000,
        cycleTime: w.cycleStartTime ? now - w.cycleStartTime : 5400,
      };

      return {
        shots: [...state.shots, shot],
        cycleCount: state.cycleCount + 1,
        workflow: {
          ...w,
          // If Fetcher hasn't delivered yet, wait for them before starting next cycle
          cyclePhase: (w.fetcherState === 'delivered' ? 'shooter_loading' : 'waiting_fetcher') as CyclePhase,
          analystState: 'confirmed',
          analystFinalAngle: finalAngle,
          currentAngle: finalAngle,
          shooterState: w.fetcherState === 'delivered' ? 'placing_ball' : 'waiting_ball',
          systemState: 'idle',
          measurerState: 'waiting',
          // Reset timestamps for new cycle
          cycleStartTime: now,
          shooterStartTime: now,
          throwTime: null,
          systemStartTime: null,
          measurerStartTime: null,
          analystStartTime: null,
        },
      };
    });
  },

  // Stop: freeze current cycle, keep all data
  stopSession: () => {
    set(s => ({
      workflow: {
        ...s.workflow,
        cyclePhase: 'session_complete' as CyclePhase,
        shooterState: 'waiting_angle',
        measurerState: 'waiting',
        analystState: 'waiting',
        systemState: 'idle',
        fetcherState: 'idle',
        cycleStartTime: null,
        shooterStartTime: null,
        throwTime: null,
        fetcherStartTime: null,
        systemStartTime: null,
        measurerStartTime: null,
        analystStartTime: null,
      },
    }));
  },

  resetSession: () => {
    set({
      targets: INITIAL_TARGETS.map(t => ({ ...t, completed: false })),
      shots: [],
      workflow: { ...initialWorkflow },
      cycleCount: 0,
      sessionStartTime: Date.now(),
    });
  },
}));
