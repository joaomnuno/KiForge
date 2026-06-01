import type { ReactNode } from "react";
import clsx from "clsx";
import "./SpecGrid.css";

interface SpecGridProps {
  children: ReactNode;
  className?: string;
}

/** Key/value technical table for inspectors (mono label left, value right). */
export function SpecGrid({ children, className }: SpecGridProps) {
  return <dl className={clsx("spec-grid", className)}>{children}</dl>;
}

interface SpecRowProps {
  label: string;
  value: ReactNode;
}

export function SpecRow({ label, value }: SpecRowProps) {
  return (
    <div className="spec-grid__row">
      <dt className="spec-grid__label">{label}</dt>
      <dd className="spec-grid__value">{value}</dd>
    </div>
  );
}
