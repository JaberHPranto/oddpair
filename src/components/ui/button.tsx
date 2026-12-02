import type { VariantProps } from "class-variance-authority";
import { cva } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";
import { TONE_BG } from "./tones";

const buttonVariants = cva(
  [
    "border-ink inline-flex items-center justify-center gap-2 rounded-full border-3",
    "font-heading font-bold transition-transform duration-100",
    "active:translate-x-[3px] active:translate-y-[3px] active:shadow-none",
    "disabled:pointer-events-none disabled:opacity-45",
  ],
  {
    variants: {
      tone: TONE_BG,
      size: {
        sm: "h-10 px-4 text-sm",
        md: "h-12 px-5 text-[15px]",
        lg: "h-14 px-6 text-base",
      },
      raised: {
        true: "shadow-hard-sm",
        false: "",
      },
      block: {
        true: "w-full",
        false: "",
      },
    },
    defaultVariants: { tone: "ink", size: "md", raised: false, block: false },
  }
);

type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants>;

export function Button({
  className,
  tone,
  size,
  raised,
  block,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(buttonVariants({ tone, size, raised, block }), className)}
      type={type}
      {...props}
    />
  );
}
