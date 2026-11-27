import { Building2, Dumbbell, HeartPulse, Mic2, Presentation, Scissors, Stethoscope, Trophy } from "lucide-react";

export function CategoryIcon({ category, className }: { category: string; className?: string }) {
  const c = category.toLowerCase();
  const Icon = c.includes("hospital") || c.includes("clinic")
    ? HeartPulse
    : c.includes("ground") || c.includes("sport")
      ? Trophy
      : c.includes("salon") || c.includes("spa")
        ? Scissors
        : c.includes("studio")
          ? Mic2
          : c.includes("meeting")
            ? Presentation
            : c.includes("consult")
              ? Stethoscope
              : c.includes("fitness")
                ? Dumbbell
                : Building2;
  return <Icon className={className ?? "h-5 w-5"} />;
}
