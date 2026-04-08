// ============================================================
// KAIZEN WORKSHOP - DATA MODEL
// Follows the swimlane diagram exactly:
// SHOOTER → SYSTEM → MEASURER → SYSTEM → ANALYST → SHOOTER
// ============================================================

export type Role = 'analyst' | 'shooter' | 'measurer' | 'fetcher' | 'manager' | 'system';

// -- Workflow states per role (matching diagram boxes) --

/** Shooter: READ ANGLE → PLACE BALL → SET ANGLE → THROW */
export type ShooterState =
  | 'waiting_angle'      // Waiting for angle from Analyst/System (READ ANGLE)
  | 'waiting_ball'       // Waiting for Fetcher to deliver ball (+)
  | 'placing_ball'       // PLACE BALL
  | 'setting_angle'      // SET ANGLE
  | 'ready_to_throw'     // Ready to THROW
  | 'thrown';            // THROW completed

/** Fetcher: FETCH BALL → GIVE BALL (parallel with System) */
export type FetcherState = 'idle' | 'fetching' | 'giving_ball' | 'delivered';

/** System: DETECT HIT → PROCESS RESULT → TARGET HIT? → CALCULATE ANGLE */
export type SystemState =
  | 'idle'
  | 'detecting_hit'      // DETECT HIT (auto after throw)
  | 'processing_result'  // PROCESS RESULT
  | 'awaiting_measurer'  // Waiting for Measurer to confirm hit
  | 'calculating_angle'  // CALCULATE REFERENCE ANGLE
  | 'angle_ready';       // DISPLAY ANGLE → waiting for Analyst

/** Measurer: CONFIRM HIT? → ADJUST HIT (validates system detection) */
export type MeasurerState =
  | 'waiting'            // Waiting for system detection
  | 'confirming_hit'     // CONFIRM HIT? decision
  | 'adjusting'          // ADJUST HIT (manual correction)
  | 'confirmed';         // Confirmation sent back to System

/** Analyst: CONFIRM ANGLE? → ADJUST ANGLE */
export type AnalystState =
  | 'waiting'            // Waiting for System to calculate angle
  | 'confirming_angle'   // CONFIRM ANGLE? decision
  | 'adjusting'          // ADJUST ANGLE
  | 'confirmed';         // Angle sent to Shooter → cycle ends

/** Overall cycle phase */
export type CyclePhase =
  | 'idle'               // No active cycle
  | 'shooter_loading'    // Shooter placing ball + setting angle
  | 'thrown'             // Ball thrown, system detecting + fetcher fetching
  | 'measurer_confirm'   // Measurer confirming hit
  | 'system_calculating' // System calculating angle
  | 'analyst_confirm'    // Analyst confirming angle
  | 'waiting_fetcher'    // Analyst done, waiting for Fetcher to deliver ball
  | 'cycle_complete'     // Angle displayed to Shooter → ready for next
  | 'session_complete';  // All targets hit → experience finished

/** A target on the board */
export interface Target {
  id: number;
  name: string;
  distance: number;
  tolerance: number;
  completed: boolean;
}

/** Full shot record for traceability */
export interface Shot {
  id: number;
  cycleNumber: number;
  targetId: number;
  targetName: string;
  // System detection
  detectedHit: boolean;
  landingPosition: number;
  // Measurer validation
  measurerConfirmedHit: boolean;
  measurerAdjusted: boolean;
  // Angle
  systemSuggestedAngle: number;
  analystConfirmedAngle: number;
  analystAdjusted: boolean;
  // Timing
  timestamp: number;
  shooterTime: number;
  fetcherTime: number;
  systemTime: number;
  measurerTime: number;
  analystTime: number;
  cycleTime: number;
}

/** Time targets from improvement plan (seconds) */
export const TIME_TARGETS = {
  measurer: 1.5,
  analyst: 2.0,
  shooter: 1.9,
  fetcher: 2.9,
  cycleTime: 5.4,
  cycleTimeGoal: 6.0,
} as const;

/** Old process times for comparison (seconds) */
export const OLD_TIMES = {
  measurer: 3.0,
  analyst: 4.0,
  shooter: 2.5,
  fetcher: 4.5,
  cycleTime: 11.4,
} as const;

/** Complete workflow state */
export interface WorkflowState {
  cyclePhase: CyclePhase;
  shooterState: ShooterState;
  fetcherState: FetcherState;
  systemState: SystemState;
  measurerState: MeasurerState;
  analystState: AnalystState;
  // Data
  currentTargetIndex: number;
  currentAngle: number | null;        // Angle displayed to Shooter
  systemDetectedHit: boolean | null;   // System auto-detection result
  systemLandingPosition: number | null;
  measurerConfirmedHit: boolean | null;
  systemSuggestedAngle: number | null; // System calculated angle
  analystFinalAngle: number | null;    // Analyst confirmed/adjusted angle
  // Timestamps for timing
  cycleStartTime: number | null;
  shooterStartTime: number | null;
  throwTime: number | null;
  fetcherStartTime: number | null;
  systemStartTime: number | null;
  measurerStartTime: number | null;
  analystStartTime: number | null;
}
