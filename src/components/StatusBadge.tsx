// Status badge with semantic colors — key UX element for at-a-glance state
import { ReactNode } from 'react';

type Variant = 'waiting' | 'ready' | 'active' | 'done' | 'error' | 'warning';

const styles: Record<Variant, string> = {
  waiting: 'bg-surface-2 text-text-dim',
  ready: 'bg-primary/20 text-primary border border-primary/40',
  active: 'bg-warning/20 text-warning border border-warning/40',
  done: 'bg-success/20 text-success border border-success/40',
  error: 'bg-danger/20 text-danger border border-danger/40',
  warning: 'bg-warning/20 text-warning border border-warning/40',
};

interface Props {
  variant: Variant;
  children: ReactNode;
  large?: boolean;
  pulse?: boolean;
}

export function StatusBadge({ variant, children, large, pulse }: Props) {
  return (
    <span
      className={`
        inline-flex items-center gap-2 rounded-lg font-semibold uppercase tracking-wide
        ${styles[variant]}
        ${large ? 'px-6 py-3 text-lg' : 'px-3 py-1.5 text-xs'}
        ${pulse ? 'pulse-glow' : ''}
      `}
    >
      <span className={`w-2.5 h-2.5 rounded-full ${
        variant === 'waiting' ? 'bg-text-dim' :
        variant === 'ready' ? 'bg-primary' :
        variant === 'active' ? 'bg-warning animate-pulse' :
        variant === 'done' ? 'bg-success' :
        variant === 'error' ? 'bg-danger' :
        'bg-warning'
      }`} />
      {children}
    </span>
  );
}
