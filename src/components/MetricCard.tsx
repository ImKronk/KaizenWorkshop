// Metric display card — large, readable at distance, clean
interface Props {
  label: string;
  value: string | number;
  unit?: string;
  accent?: 'default' | 'success' | 'warning' | 'danger';
  small?: boolean;
}

const accentColors = {
  default: 'text-text',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
};

export function MetricCard({ label, value, unit, accent = 'default', small }: Props) {
  return (
    <div className="bg-surface rounded-xl p-4 flex flex-col gap-1">
      <span className="text-text-dim text-xs uppercase tracking-wider font-medium">{label}</span>
      <div className="flex items-baseline gap-1">
        <span className={`${small ? 'text-2xl' : 'text-3xl'} font-bold tabular-nums ${accentColors[accent]}`}>
          {value}
        </span>
        {unit && <span className="text-text-dim text-sm">{unit}</span>}
      </div>
    </div>
  );
}
