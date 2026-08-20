import { useId } from "react";

export function MiniSparkline({
  data = [12, 18, 15, 24, 22, 32, 28],
  color = "var(--color-primary)",
  width = 90,
  height = 28,
  isPositive = true,
}: {
  data?: number[];
  color?: string;
  width?: number;
  height?: number;
  isPositive?: boolean;
}) {
  const gradientId = useId();

  if (!data || data.length < 2) return null;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min === 0 ? 1 : max - min;
  const padding = 3;
  const h = height - padding * 2;
  const w = width - padding * 2;

  const points = data.map((val, idx) => {
    const x = padding + (idx / (data.length - 1)) * w;
    const y = height - padding - ((val - min) / range) * h;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const pathD = `M ${points.join(" L ")}`;
  const areaD = `${pathD} L ${width - padding},${height} L ${padding},${height} Z`;

  const strokeColor = color.startsWith("var(")
    ? color
    : isPositive
    ? "var(--color-success)"
    : "var(--color-warning)";

  return (
    <div className="relative inline-flex items-center" style={{ width: `${width}px`, height: `${height}px` }}>
      <svg width={width} height={height} className="overflow-visible">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity={0.25} />
            <stop offset="100%" stopColor={strokeColor} stopOpacity={0} />
          </linearGradient>
        </defs>

        {/* Fill Area */}
        <path d={areaD} fill={`url(#${gradientId})`} />

        {/* Line Stroke */}
        <path
          d={pathD}
          fill="none"
          stroke={strokeColor}
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Endpoint Highlight Dot */}
        {points.length > 0 && (
          <circle
            cx={points[points.length - 1]?.split(",")[0]}
            cy={points[points.length - 1]?.split(",")[1]}
            r={2.5}
            fill={strokeColor}
            className="animate-pulse"
          />
        )}
      </svg>
    </div>
  );
}
