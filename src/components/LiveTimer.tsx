// Live timer — shows elapsed time for current step, updates every 100ms
// Highlights delays vs target time with color changes
import { useState, useEffect } from 'react';

interface Props {
  startTime: number | null;
  targetSeconds?: number;
  label?: string;
}

export function LiveTimer({ startTime, targetSeconds, label }: Props) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!startTime) { setElapsed(0); return; }
    const interval = setInterval(() => {
      setElapsed((Date.now() - startTime) / 1000);
    }, 100);
    return () => clearInterval(interval);
  }, [startTime]);

  const isOver = targetSeconds ? elapsed > targetSeconds : false;
  const isWarning = targetSeconds ? elapsed > targetSeconds * 0.8 : false;

  return (
    <div className="flex items-center gap-2">
      {label && <span className="text-text-dim text-xs uppercase">{label}</span>}
      <span className={`text-xl font-mono font-bold tabular-nums ${
        isOver ? 'text-danger' : isWarning ? 'text-warning' : 'text-text'
      }`}>
        {elapsed.toFixed(1)}s
      </span>
      {targetSeconds && (
        <span className="text-text-dim text-xs">/ {targetSeconds}s</span>
      )}
    </div>
  );
}
