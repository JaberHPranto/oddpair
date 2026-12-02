"use client";

import type { KeyboardEvent, PointerEvent, ReactNode } from "react";
import { useCallback, useState } from "react";
import { cn } from "@/lib/cn";

interface Drag {
  from: number;
  offset: number;
  rowHeight: number;
  startY: number;
}

function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const next = [...items];
  const [item] = next.splice(from, 1);
  if (item !== undefined) {
    next.splice(to, 0, item);
  }
  return next;
}

function Row({
  index,
  count,
  label,
  drag,
  onStart,
  onMove,
  onEnd,
  onKey,
  children,
}: {
  index: number;
  count: number;
  label: string;
  drag: Drag | null;
  onStart: (index: number, event: PointerEvent<HTMLButtonElement>) => void;
  onMove: (event: PointerEvent<HTMLButtonElement>) => void;
  onEnd: () => void;
  onKey: (index: number, event: KeyboardEvent<HTMLButtonElement>) => void;
  children: ReactNode;
}) {
  const dragging = drag?.from === index;
  const handleDown = useCallback(
    (event: PointerEvent<HTMLButtonElement>) => onStart(index, event),
    [index, onStart]
  );
  const handleKey = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>) => onKey(index, event),
    [index, onKey]
  );
  return (
    <li
      className={cn(
        "flex items-center gap-2",
        dragging && "relative z-10 opacity-90"
      )}
      style={
        dragging ? { transform: `translateY(${drag.offset}px)` } : undefined
      }
    >
      <div className="min-w-0 flex-1">{children}</div>
      <button
        aria-label={`Reorder ${label}, position ${index + 1} of ${count}. Use arrow keys.`}
        className="text-ink-muted flex size-11 shrink-0 cursor-grab touch-none items-center justify-center"
        onKeyDown={handleKey}
        onPointerCancel={onEnd}
        onPointerDown={handleDown}
        onPointerMove={onMove}
        onPointerUp={onEnd}
        type="button"
      >
        <svg
          aria-hidden="true"
          fill="currentColor"
          height="20"
          viewBox="0 0 24 24"
          width="20"
        >
          <circle cx="9" cy="6" r="1.8" />
          <circle cx="15" cy="6" r="1.8" />
          <circle cx="9" cy="12" r="1.8" />
          <circle cx="15" cy="12" r="1.8" />
          <circle cx="9" cy="18" r="1.8" />
          <circle cx="15" cy="18" r="1.8" />
        </svg>
      </button>
    </li>
  );
}

/** A list reordered by dragging the handle (touch or mouse) or with arrow keys. */
export function SortableList<T>({
  items,
  getKey,
  getLabel,
  render,
  onReorder,
}: {
  items: readonly T[];
  getKey: (item: T) => string;
  getLabel: (item: T) => string;
  render: (item: T) => ReactNode;
  onReorder: (next: T[]) => void;
}) {
  const [drag, setDrag] = useState<Drag | null>(null);

  const onStart = useCallback(
    (index: number, event: PointerEvent<HTMLButtonElement>) => {
      event.currentTarget.setPointerCapture(event.pointerId);
      const row = event.currentTarget.closest("li");
      const gap = 12;
      setDrag({
        from: index,
        startY: event.clientY,
        offset: 0,
        rowHeight: (row?.getBoundingClientRect().height ?? 72) + gap,
      });
    },
    []
  );

  const onMove = useCallback((event: PointerEvent<HTMLButtonElement>) => {
    setDrag((current) =>
      current ? { ...current, offset: event.clientY - current.startY } : null
    );
  }, []);

  const onEnd = useCallback(() => {
    if (drag) {
      const shift = Math.round(drag.offset / drag.rowHeight);
      const to = Math.max(0, Math.min(items.length - 1, drag.from + shift));
      if (to !== drag.from) {
        onReorder(moveItem(items, drag.from, to));
      }
    }
    setDrag(null);
  }, [drag, items, onReorder]);

  const onKey = useCallback(
    (index: number, event: KeyboardEvent<HTMLButtonElement>) => {
      const delta = { ArrowUp: -1, ArrowDown: 1 }[event.key];
      if (delta === undefined) {
        return;
      }
      event.preventDefault();
      const to = index + delta;
      if (to >= 0 && to < items.length) {
        onReorder(moveItem(items, index, to));
      }
    },
    [items, onReorder]
  );

  return (
    <ul className="flex flex-col gap-3">
      {items.map((item, index) => (
        <Row
          count={items.length}
          drag={drag}
          index={index}
          key={getKey(item)}
          label={getLabel(item)}
          onEnd={onEnd}
          onKey={onKey}
          onMove={onMove}
          onStart={onStart}
        >
          {render(item)}
        </Row>
      ))}
    </ul>
  );
}
