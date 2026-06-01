import clsx from "clsx";
import "./StatusDot.css";

export type StatusTone =
  | "success"
  | "warning"
  | "error"
  | "primary"
  | "neutral";

interface StatusDotProps {
  tone?: StatusTone;
  label?: string;
  className?: string;
}

/**
 * The "dot" half of the dot-and-tint language (DESIGN.md §5): a 6px semantic
 * mark, optionally paired with a label. Status is conveyed by the label text
 * too, never colour alone.
 */
export function StatusDot({
  tone = "neutral",
  label,
  className
}: StatusDotProps) {
  return (
    <span className={clsx("status-dot", `status-dot--${tone}`, className)}>
      <span className="status-dot__mark" aria-hidden="true" />
      {label ? <span className="status-dot__label">{label}</span> : null}
    </span>
  );
}
