"use client";

import type { ReactNode } from "react";
import { useCallback, useEffect, useRef } from "react";
import { cn } from "@/lib/cn";

/**
 * Bottom sheet on a native `<dialog>`: focus trapping, Esc to close and the
 * backdrop come from the browser.
 */
export function Sheet({
  open,
  onClose,
  label,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) {
      return;
    }
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const onBackdrop = useCallback(
    (event: React.MouseEvent<HTMLDialogElement>) => {
      if (event.target === event.currentTarget) {
        onClose();
      }
    },
    [onClose]
  );

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: Esc is handled natively by <dialog>
    <dialog
      aria-label={label}
      className={cn(
        "bg-paper border-ink m-0 mt-auto w-full max-w-none rounded-t-[28px] border-3 border-b-0 p-0",
        "backdrop:bg-ink/50 mx-auto max-h-[85dvh] sm:max-w-[480px]",
        className
      )}
      onClick={onBackdrop}
      onClose={onClose}
      ref={ref}
    >
      <div className="flex flex-col gap-3 px-[18px] pt-3 pb-8">
        <span
          aria-hidden="true"
          className="bg-ink/25 mx-auto h-1.5 w-12 rounded-full"
        />
        {children}
      </div>
    </dialog>
  );
}
