"use client";

import type { PointerEvent as ReactPointerEvent } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import type { Stroke } from "../draw-kit";
import { CANVAS_SIZE, PALETTE, simplifyPoints, WIDTHS } from "../draw-kit";

const COLOR_NAMES = ["Ink", "Red", "Yellow", "Green", "Blue", "Purple"];
const WIDTH_NAMES = ["Thin", "Medium", "Thick"];

function paint(
  context: CanvasRenderingContext2D,
  stroke: Stroke,
  scale: number
) {
  const { points } = stroke;
  context.strokeStyle = PALETTE[stroke.color] ?? PALETTE[0];
  context.fillStyle = context.strokeStyle;
  context.lineWidth = (WIDTHS[stroke.width] ?? WIDTHS[0]) * scale;
  context.lineCap = "round";
  context.lineJoin = "round";
  if (points.length === 2) {
    context.beginPath();
    context.arc(
      (points[0] as number) * scale,
      (points[1] as number) * scale,
      context.lineWidth / 2,
      0,
      Math.PI * 2
    );
    context.fill();
    return;
  }
  context.beginPath();
  context.moveTo((points[0] as number) * scale, (points[1] as number) * scale);
  for (let index = 2; index < points.length; index += 2) {
    context.lineTo(
      (points[index] as number) * scale,
      (points[index + 1] as number) * scale
    );
  }
  context.stroke();
}

/**
 * A square canvas that replays strokes and, when editable, records new ones.
 * Finished strokes stay drawn locally until the server echoes them back.
 */
export function DrawingCanvas({
  strokes,
  editable,
  color,
  width,
  label,
  onStroke,
}: {
  strokes: Stroke[];
  editable: boolean;
  color: number;
  width: number;
  label: string;
  onStroke?: (stroke: Stroke) => void;
}) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const live = useRef<number[] | null>(null);
  const [pending, setPending] = useState<Stroke[]>([]);
  const [size, setSize] = useState(0);

  // Server state caught up: drop the local copies.
  // biome-ignore lint/correctness/useExhaustiveDependencies: clear whenever the stroke list changes
  useEffect(() => {
    setPending([]);
  }, [strokes.length]);

  useEffect(() => {
    const element = canvas.current;
    if (!element) {
      return;
    }
    const observer = new ResizeObserver(([entry]) => {
      setSize(entry?.contentRect.width ?? 0);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const redraw = useCallback(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!(element && context && size > 0)) {
      return;
    }
    const ratio = window.devicePixelRatio || 1;
    if (element.width !== Math.round(size * ratio)) {
      element.width = Math.round(size * ratio);
      element.height = Math.round(size * ratio);
    }
    const scale = (size * ratio) / CANVAS_SIZE;
    context.clearRect(0, 0, element.width, element.height);
    for (const stroke of [...strokes, ...pending]) {
      paint(context, stroke, scale);
    }
    if (live.current && live.current.length >= 2) {
      paint(context, { points: live.current, color, width }, scale);
    }
  }, [color, pending, size, strokes, width]);

  useEffect(() => {
    redraw();
  }, [redraw]);

  const toPoint = useCallback((event: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return [
      ((event.clientX - rect.left) / rect.width) * CANVAS_SIZE,
      ((event.clientY - rect.top) / rect.height) * CANVAS_SIZE,
    ];
  }, []);

  const down = useCallback(
    (event: ReactPointerEvent<HTMLCanvasElement>) => {
      if (!editable) {
        return;
      }
      event.currentTarget.setPointerCapture(event.pointerId);
      live.current = toPoint(event);
      redraw();
    },
    [editable, redraw, toPoint]
  );
  const move = useCallback(
    (event: ReactPointerEvent<HTMLCanvasElement>) => {
      if (!live.current) {
        return;
      }
      live.current.push(...toPoint(event));
      redraw();
    },
    [redraw, toPoint]
  );
  const up = useCallback(() => {
    const points = live.current;
    live.current = null;
    if (!(points && onStroke)) {
      return;
    }
    const stroke: Stroke = { points: simplifyPoints(points), color, width };
    setPending((current) => [...current, stroke]);
    onStroke(stroke);
  }, [color, onStroke, width]);

  return (
    <canvas
      aria-label={label}
      className={cn(
        "border-ink shadow-hard aspect-square w-full rounded-2xl border-3 bg-white",
        editable && "cursor-crosshair touch-none"
      )}
      onPointerCancel={up}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      ref={canvas}
      role="img"
    />
  );
}

function Swatch({
  index,
  selected,
  onPick,
}: {
  index: number;
  selected: boolean;
  onPick: (index: number) => void;
}) {
  const onClick = useCallback(() => onPick(index), [index, onPick]);
  return (
    <button
      aria-label={COLOR_NAMES[index]}
      aria-pressed={selected}
      className={cn(
        "border-ink size-11 rounded-full border-3",
        selected && "ring-ink ring-2 ring-offset-2"
      )}
      onClick={onClick}
      style={{ background: PALETTE[index] }}
      type="button"
    />
  );
}

function WidthButton({
  index,
  selected,
  onPick,
}: {
  index: number;
  selected: boolean;
  onPick: (index: number) => void;
}) {
  const onClick = useCallback(() => onPick(index), [index, onPick]);
  return (
    <button
      aria-label={WIDTH_NAMES[index]}
      aria-pressed={selected}
      className={cn(
        "border-ink flex size-11 items-center justify-center rounded-full border-3",
        selected ? "bg-sun" : "bg-white"
      )}
      onClick={onClick}
      type="button"
    >
      <span
        className="bg-ink rounded-full"
        style={{ width: 4 + index * 5, height: 4 + index * 5 }}
      />
    </button>
  );
}

/** Colour, pen size and undo. */
export function DrawingTools({
  color,
  width,
  onColor,
  onWidth,
  onUndo,
  canUndo,
}: {
  color: number;
  width: number;
  onColor: (index: number) => void;
  onWidth: (index: number) => void;
  onUndo: () => void;
  canUndo: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex gap-1.5">
        {PALETTE.map((hex, index) => (
          <Swatch
            index={index}
            key={hex}
            onPick={onColor}
            selected={color === index}
          />
        ))}
      </div>
      <div className="flex gap-1.5">
        {WIDTHS.map((px, index) => (
          <WidthButton
            index={index}
            key={px}
            onPick={onWidth}
            selected={width === index}
          />
        ))}
        <button
          aria-label="Undo"
          className="border-ink flex size-11 items-center justify-center rounded-full border-3 bg-white text-lg font-extrabold disabled:opacity-40"
          disabled={!canUndo}
          onClick={onUndo}
          type="button"
        >
          ↶
        </button>
      </div>
    </div>
  );
}

/** Pen state shared by the drawing boards. */
export function usePen() {
  const [color, setColor] = useState(0);
  const [width, setWidth] = useState(1);
  return { color, width, setColor, setWidth };
}
