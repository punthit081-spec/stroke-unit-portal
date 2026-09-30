import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface GlassPanelProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
}

export function GlassPanel({ className, interactive = false, ...props }: GlassPanelProps) {
  return (
    <div
      className={cn(
        "glass-panel rounded-2xl",
        interactive && "transition duration-300 hover:-translate-y-1 hover:border-med-cyan/40 hover:shadow-glow",
        className
      )}
      {...props}
    />
  );
}
