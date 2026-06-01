import clsx from "clsx";
import "./ProtocolBadge.css";

interface ProtocolBadgeProps {
  protocol: string;
  className?: string;
}

/** Small mono chip for a protocol tag (SPI / I2C / UART / GPIO …). */
export function ProtocolBadge({ protocol, className }: ProtocolBadgeProps) {
  return <span className={clsx("protocol-badge", className)}>{protocol}</span>;
}
