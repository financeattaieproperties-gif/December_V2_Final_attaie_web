import React, { useEffect } from "react";
import { motion, useReducedMotion, useSpring, useTransform } from "motion/react";

export interface LoaderLiquidProgressProps
  extends React.HTMLAttributes<HTMLDivElement> {
  progress?: number; // 0 to 100
  height?: number; // in pixels, default 14
  showValue?: boolean;
  statusText?: string;
  colorScheme?: "emerald" | "amber" | "blue" | "violet";
}

const colorSchemes = {
  emerald: {
    barBg: "var(--ap-positive)",
    text: "var(--staff-positive-text)",
  },
  amber: {
    barBg: "var(--ap-warning)",
    text: "var(--ap-warning)",
  },
  blue: {
    barBg: "var(--ap-primary)",
    text: "var(--staff-link)",
  },
  violet: {
    barBg: "var(--ap-primary)",
    text: "var(--staff-link)",
  },
};

export function LoaderLiquidProgress({
  progress = 0,
  height = 14,
  showValue = false,
  statusText,
  colorScheme = "emerald",
  className,
  style,
  ...props
}: LoaderLiquidProgressProps) {
  const clamped = Math.max(0, Math.min(100, progress));
  const scheme = colorSchemes[colorScheme] || colorSchemes.emerald;
  const reduceMotion = useReducedMotion();

  const springProgress = useSpring(clamped, {
    stiffness: 100,
    damping: 18,
    mass: 0.8,
  });

  useEffect(() => {
    springProgress.set(clamped);
  }, [clamped, springProgress]);

  const width = useTransform(
    springProgress,
    (val) => `${Math.max(0, Math.min(100, val))}%`
  );

  return (
    <div
      className={className}
      style={{
        width: "100%",
        display: "flex",
        flexDirection: "column",
        gap: 6,
        userSelect: "none",
        ...style,
      }}
      {...props}
    >
      {(statusText || showValue) && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: 12,
            fontWeight: 600,
            color: "var(--ap-muted)",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          <span>{statusText || "Uploading"}</span>
          {showValue && (
            <span
              style={{
                fontFamily:
                  "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                fontWeight: 700,
                color: scheme.text,
              }}
            >
              {Math.round(clamped)}%
            </span>
          )}
        </div>
      )}

      {/* Progress Track */}
      <div
        style={{
          position: "relative",
          width: "100%",
          height: height + 4,
          overflow: "hidden",
          borderRadius: 999,
          padding: 2,
          background: "var(--ap-canvas)",
          border: "1px solid var(--ap-border)",
        }}
      >
        {/* Animated Liquid Bar */}
        <motion.div
          style={{
            position: "relative",
            height: "100%",
            width: reduceMotion ? `${clamped}%` : width,
            borderRadius: 999,
            background: scheme.barBg,
          }}
        />
      </div>
    </div>
  );
}

export default LoaderLiquidProgress;
