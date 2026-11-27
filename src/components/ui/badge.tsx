import { AlertTriangle, Ban, CheckCircle2, CircleDot, Clock, RotateCcw, XCircle, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Tone = "neutral" | "primary" | "success" | "warning" | "danger";

const tones: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground border-border",
  primary: "bg-primary/10 text-primary border-primary/20",
  success: "bg-success/10 text-success border-success/25",
  warning: "bg-warning/10 text-warning border-warning/25",
  danger: "bg-danger/10 text-danger border-danger/25",
};

export function Badge({ tone = "neutral", className, children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium", tones[tone], className)}>
      {children}
    </span>
  );
}

const MAP: Record<string, [Tone, string, LucideIcon]> = {
  PENDING: ["warning", "Awaiting payment", Clock],
  CONFIRMED: ["success", "Confirmed", CheckCircle2],
  CANCEL_REQUESTED: ["warning", "Cancellation requested", AlertTriangle],
  CANCELLED: ["danger", "Cancelled", XCircle],
  EXPIRED: ["neutral", "Expired", Ban],
  COMPLETED: ["primary", "Completed", CheckCircle2],
  OPEN: ["warning", "Open", CircleDot],
  APPROVED: ["success", "Approved", CheckCircle2],
  REJECTED: ["danger", "Rejected", XCircle],
  CREATED: ["neutral", "Created", Clock],
  PAID: ["success", "Paid", CheckCircle2],
  FAILED: ["danger", "Failed", XCircle],
  PARTIALLY_REFUNDED: ["primary", "Partially refunded", RotateCcw],
  REFUNDED: ["primary", "Refunded", RotateCcw],
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const [tone, label, Icon] = MAP[status] ?? (["neutral", status, CircleDot] as [Tone, string, LucideIcon]);
  return (
    <Badge tone={tone} className={className}>
      <Icon className="h-3.5 w-3.5" />
      {label}
    </Badge>
  );
}
