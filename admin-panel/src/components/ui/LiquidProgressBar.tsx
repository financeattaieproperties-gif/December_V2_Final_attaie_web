import * as React from "react";
import { cn } from "../../lib/utils";

interface LiquidProgressBarProps {
  progress: number; // 0 to 100
  className?: string;
}

export function LiquidProgressBar({ progress, className }: LiquidProgressBarProps) {
  const value = Number.isFinite(progress) ? Math.min(100, Math.max(0, progress)) : 0;
  return (
    <div className={cn("admin-upload-progress", className)} style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%' }}>
        {/* Liquid effect simulation */}
        {/* Use native progress feedback instead of the retired decorative wave asset. */}
      <progress aria-label="Image upload progress" max={100} value={value} style={{ flex: 1, minWidth: 0, height: 8, accentColor: 'var(--ap-primary, #0072BC)' }} />
      <span style={{ fontSize: 12, fontVariantNumeric: 'tabular-nums', color: 'var(--ap-muted, #64748B)' }}>
        {Math.round(value)}%
      </span>
    </div>
  );
}
