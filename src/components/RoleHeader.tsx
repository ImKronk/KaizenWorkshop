// Role header — identifies which screen/role is active
interface Props {
  role: string;
  icon: string;
  subtitle?: string;
}

export function RoleHeader({ role, icon, subtitle }: Props) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <span className="text-3xl">{icon}</span>
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{role}</h1>
        {subtitle && <p className="text-text-dim text-sm">{subtitle}</p>}
      </div>
    </div>
  );
}
