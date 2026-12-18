import { shapePath } from "@/lib/shapes";
import type { ShapeId } from "@/pack.config";

/** Flat patch shape. `fill` defaults to the current theme colour. */
export function ShapeIcon({
  shape,
  fill = "var(--color-bubblegum)",
  className = "",
  style,
}: {
  shape: ShapeId;
  fill?: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg viewBox="0 0 100 100" className={className} style={style} aria-hidden="true" focusable="false">
      <path d={shapePath(shape)} fill={fill} />
      {/* the cloudy centre every PUPI patch has */}
      <circle cx="50" cy="50" r="13" fill="#fff" fillOpacity="0.7" />
    </svg>
  );
}
