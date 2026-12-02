"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";

export type MapPoint = { id: string; label: string; x: number; y: number; role: "self" | "rival" | "other" };

const SIZE = 400;
const PAD = 36;
const toPx = (v: number) => PAD + (v / 100) * (SIZE - PAD * 2);
const clamp = (v: number) => Math.min(100, Math.max(0, Math.round(v)));

/**
 * A two axis positioning map. Points can be dragged with a pointer or moved with arrow keys.
 * Coordinates are 0 to 100 on each axis; y grows upward.
 */
export function PositioningMap({
  xAxis,
  yAxis,
  points,
  onMove,
}: {
  xAxis: string;
  yAxis: string;
  points: MapPoint[];
  onMove: (id: string, x: number, y: number) => void;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const dragging = useRef<string | null>(null);

  function fromEvent(e: React.PointerEvent) {
    const rect = svg.current!.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * SIZE;
    const sy = ((e.clientY - rect.top) / rect.height) * SIZE;
    return { x: clamp(((sx - PAD) / (SIZE - PAD * 2)) * 100), y: clamp(100 - ((sy - PAD) / (SIZE - PAD * 2)) * 100) };
  }

  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      className="bg-card w-full max-w-[480px] touch-none rounded-xl border select-none"
      role="group"
      aria-label={`Positioning map: ${xAxis} by ${yAxis}`}
      data-testid="positioning-map"
      onPointerMove={(e) => {
        if (!dragging.current) return;
        const p = fromEvent(e);
        onMove(dragging.current, p.x, p.y);
      }}
      onPointerUp={() => (dragging.current = null)}
      onPointerLeave={() => (dragging.current = null)}
    >
      <line x1={PAD} y1={SIZE / 2} x2={SIZE - PAD} y2={SIZE / 2} className="stroke-border" strokeWidth={1} />
      <line x1={SIZE / 2} y1={PAD} x2={SIZE / 2} y2={SIZE - PAD} className="stroke-border" strokeWidth={1} />
      <rect x={PAD} y={PAD} width={SIZE - PAD * 2} height={SIZE - PAD * 2} fill="none" className="stroke-border" />
      <text x={SIZE / 2} y={SIZE - 10} textAnchor="middle" className="fill-muted-foreground text-[12px]">
        {xAxis} →
      </text>
      <text x={14} y={SIZE / 2} textAnchor="middle" transform={`rotate(-90 14 ${SIZE / 2})`} className="fill-muted-foreground text-[12px]">
        {yAxis} →
      </text>
      {points.map((p) => (
        <g
          key={p.id}
          transform={`translate(${toPx(p.x)} ${toPx(100 - p.y)})`}
          tabIndex={0}
          role="button"
          aria-label={`${p.label}: ${xAxis} ${p.x}, ${yAxis} ${p.y}. Use arrow keys to move.`}
          data-testid={`map-point-${p.id}`}
          className="cursor-grab outline-none focus-visible:[&>circle]:stroke-[3px]"
          onPointerDown={(e) => {
            (e.target as Element).setPointerCapture?.(e.pointerId);
            dragging.current = p.id;
          }}
          onKeyDown={(e) => {
            const d = e.shiftKey ? 10 : 2;
            const moves: Record<string, [number, number]> = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, d], ArrowDown: [0, -d] };
            const m = moves[e.key];
            if (!m) return;
            e.preventDefault();
            onMove(p.id, clamp(p.x + m[0]), clamp(p.y + m[1]));
          }}
        >
          <circle
            r={p.role === "self" ? 9 : 6}
            className={cn(
              "stroke-background",
              p.role === "self" ? "fill-primary" : p.role === "rival" ? "fill-destructive" : "fill-muted-foreground",
            )}
            strokeWidth={2}
          />
          <text y={-12} textAnchor="middle" className={cn("text-[11px]", p.role === "self" ? "fill-primary font-semibold" : "fill-foreground")}>
            {p.label.length > 22 ? `${p.label.slice(0, 21)}…` : p.label}
          </text>
        </g>
      ))}
    </svg>
  );
}
