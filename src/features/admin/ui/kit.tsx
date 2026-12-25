"use client";

import { ConvexError } from "convex/values";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Small building blocks for the desktop-first admin console. */

export function Panel({
  title,
  children,
  actions,
}: {
  title: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section className="border-ink shadow-hard-sm flex flex-col gap-3 rounded-[18px] border-3 bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-lg font-extrabold">{title}</h2>
        {actions}
      </div>
      {children}
    </section>
  );
}

export function Stat({
  label,
  value,
  note,
}: {
  label: string;
  value: ReactNode;
  note?: string;
}) {
  return (
    <div className="border-ink bg-paper rounded-[14px] border-3 p-3">
      <p className="text-xs font-extrabold tracking-[0.12em]">
        {label.toUpperCase()}
      </p>
      <p className="font-display text-3xl leading-tight">{value}</p>
      {note ? (
        <p className="text-ink-muted text-xs font-semibold">{note}</p>
      ) : null}
    </div>
  );
}

export function Table({
  head,
  rows,
  empty = "Nothing here yet.",
}: {
  head: string[];
  rows: ReactNode[][];
  empty?: string;
}) {
  if (rows.length === 0) {
    return <p className="text-ink-muted text-sm font-semibold">{empty}</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-ink border-b-2">
            {head.map((cell) => (
              <th className="px-2 py-1.5 font-extrabold" key={cell} scope="col">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: display-only rows
            <tr className="border-b border-dashed" key={index}>
              {row.map((cell, cellIndex) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: display-only cells
                <td className="px-2 py-1.5 align-top" key={cellIndex}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SmallButton({
  children,
  onClick,
  tone = "paper",
  disabled,
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  tone?: "paper" | "coral" | "mint" | "ink";
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  const tones = {
    paper: "bg-white",
    coral: "bg-coral",
    mint: "bg-mint",
    ink: "bg-ink text-white",
  };
  return (
    <button
      className={cn(
        "border-ink rounded-full border-2 px-3 py-1 text-sm font-extrabold disabled:opacity-40",
        tones[tone]
      )}
      disabled={disabled}
      onClick={onClick}
      type={type}
    >
      {children}
    </button>
  );
}

export const inputClass =
  "border-ink rounded-[10px] border-2 bg-white px-2.5 py-1.5 text-sm font-semibold";

export function when(time: number) {
  return new Date(time).toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Dhaka",
  });
}

export function usd(value: number) {
  return `$${value.toFixed(value < 1 ? 4 : 2)}`;
}

export function errorText(error: unknown) {
  if (error instanceof ConvexError) {
    const data = error.data as { message?: string; code?: string };
    return data.message ?? data.code ?? "Failed";
  }
  return error instanceof Error ? error.message : "Failed";
}
