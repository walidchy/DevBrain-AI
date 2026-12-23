import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export default function Metric({
  label,
  value,
  note,
  Icon,
}: {
  label: string;
  value: ReactNode;
  note?: string;
  Icon: LucideIcon;
}) {
  return (
    <div className="metric card">
      <Icon />
      <small>{label}</small>
      <strong>{value}</strong>
      {note && <span>{note}</span>}
    </div>
  );
}
