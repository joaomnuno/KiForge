import clsx from "clsx";
import "./ProgressBar.css";

interface ProgressBarProps {
  value: number;
  max?: number;
  label?: string;
  tone?: "primary" | "warning" | "error";
  showPercent?: boolean;
}

/** Horizontal usage meter (assigned vs available, coverage, etc). */
export function ProgressBar({
  value,
  max = 100,
  label,
  tone = "primary",
  showPercent = true
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 1;
  const pct = Math.max(0, Math.min(100, Math.round((value / safeMax) * 100)));

  return (
    <div className="progress-bar">
      {(label || showPercent) && (
        <div className="progress-bar__head">
          {label ? <span className="progress-bar__label">{label}</span> : null}
          {showPercent ? (
            <span className="progress-bar__pct">{pct}%</span>
          ) : null}
        </div>
      )}
      <div
        className="progress-bar__track"
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-label={label}
      >
        <div
          className={clsx("progress-bar__fill", `progress-bar__fill--${tone}`)}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
