'use client';

import React, { type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type FlowButtonVariant = "primary" | "saffron" | "outline-dark" | "outline-light";
export type FlowButtonSize = "md" | "lg";

export interface FlowButtonProps {
  text: string;
  href?: string;
  external?: boolean;
  onClick?: (e: React.MouseEvent<HTMLElement>) => void;
  variant?: FlowButtonVariant;
  size?: FlowButtonSize;
  icon?: ReactNode;
  className?: string;
  disabled?: boolean;
  "aria-label"?: string;
  "aria-describedby"?: string;
  id?: string;
}

const VARIANT_CLASSES: Record<
  FlowButtonVariant,
  { root: string; circle: string; arrow: string }
> = {
  primary: {
    root:
      "border-[1.5px] border-[#B91C1C] bg-[#B91C1C] text-white " +
      "hover:border-[#991B1B] focus-visible:border-[#991B1B] " +
      "focus-visible:ring-[#FF8A33] focus-visible:ring-offset-[#0B121E]",
    circle: "bg-[#881313]",
    arrow: "stroke-white"
  },
  saffron: {
    root:
      "border-[1.5px] border-[#C24D00] bg-[#C24D00] text-white " +
      "hover:border-[#9A3D00] focus-visible:border-[#9A3D00] " +
      "focus-visible:ring-[#0B4084] dark:focus-visible:ring-[#58A6FF]",
    circle: "bg-[#9A3D00]",
    arrow: "stroke-white"
  },
  "outline-dark": {
    root:
      "border-[1.5px] border-white/75 bg-transparent text-white " +
      "hover:border-white hover:text-[#0B121E] focus-visible:border-white focus-visible:text-[#0B121E] " +
      "focus-visible:ring-[#FF8A33] focus-visible:ring-offset-[#0B121E]",
    circle: "bg-white",
    arrow: "stroke-white group-hover:stroke-[#0B121E] group-focus-visible:stroke-[#0B121E]"
  },
  "outline-light": {
    root:
      "border-[1.5px] border-[#374151] bg-transparent text-[#111827] " +
      "dark:border-[#9CA3AF] dark:text-[#EEF2F7] " +
      "hover:border-[#111827] hover:text-white focus-visible:border-[#111827] focus-visible:text-white " +
      "dark:hover:border-[#EEF2F7] dark:hover:text-[#0D1117] dark:focus-visible:border-[#EEF2F7] dark:focus-visible:text-[#0D1117] " +
      "focus-visible:ring-[#D95B00]",
    circle: "bg-[#111827] dark:bg-[#EEF2F7]",
    arrow:
      "stroke-[#111827] dark:stroke-[#EEF2F7] " +
      "group-hover:stroke-white group-focus-visible:stroke-white " +
      "dark:group-hover:stroke-[#0D1117] dark:group-focus-visible:stroke-[#0D1117]"
  }
};

const SIZE_CLASSES: Record<FlowButtonSize, string> = {
  md: "min-h-12 pl-7 pr-11 py-2.5 text-[1rem] leading-snug",
  lg: "min-h-14 pl-8 pr-12 py-3 text-[1.125rem] leading-snug"
};

export function FlowButton({
  text,
  href,
  external = false,
  onClick,
  variant = "primary",
  size = "md",
  icon,
  className,
  disabled = false,
  ...rest
}: FlowButtonProps) {
  const v = VARIANT_CLASSES[variant];

  const baseClasses = cn(
    "group relative inline-flex items-center justify-center gap-2 overflow-hidden",
    "rounded-full font-semibold no-underline cursor-pointer select-none text-center",
    "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-offset-2",
    "motion-safe:transition-[border-radius,color,background-color,border-color,transform] motion-safe:duration-500 motion-safe:ease-[cubic-bezier(0.23,1,0.32,1)]",
    "motion-safe:hover:rounded-[12px] motion-safe:focus-visible:rounded-[12px] motion-safe:active:scale-[0.97]",
    "motion-reduce:transition-none",
    "forced-colors:border-[2px] forced-colors:border-[ButtonText] forced-colors:text-[ButtonText] forced-colors:bg-[ButtonFace]",
    disabled && "opacity-50 pointer-events-none cursor-not-allowed",
    SIZE_CLASSES[size],
    v.root,
    className
  );

  const innerContent = (
    <>
      {/* Expanding circle sized relative to button width so it covers any label */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2",
          "w-[150%] aspect-square rounded-full scale-0 opacity-0",
          "group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100",
          "motion-safe:transition-[transform,opacity] motion-safe:duration-700 motion-safe:ease-[cubic-bezier(0.19,1,0.22,1)]",
          "motion-reduce:hidden",
          v.circle
        )}
      />

      {/* Left arrow (slides in on hover/focus) */}
      <ArrowRight
        aria-hidden="true"
        strokeWidth={2}
        className={cn(
          "pointer-events-none absolute left-[-25%] w-4 h-4 fill-none z-[2]",
          "group-hover:left-4 group-focus-visible:left-4",
          "motion-safe:transition-all motion-safe:duration-700 motion-safe:ease-[cubic-bezier(0.34,1.56,0.64,1)]",
          "motion-reduce:hidden",
          v.arrow
        )}
      />

      {/* Label + optional leading icon */}
      <span
        className={cn(
          "relative z-[1] inline-flex items-center justify-center gap-2 text-center",
          "motion-safe:-translate-x-1 motion-safe:group-hover:translate-x-2 motion-safe:group-focus-visible:translate-x-2",
          "motion-safe:transition-transform motion-safe:duration-700 motion-safe:ease-out",
          "motion-reduce:translate-x-0 motion-reduce:transition-none"
        )}
      >
        {icon && (
          <span aria-hidden="true" className="inline-flex shrink-0 items-center">
            {icon}
          </span>
        )}
        <span>{text}</span>
        {external && <span className="sr-only"> (opens in a new tab)</span>}
      </span>

      {/* Right arrow (slides out on hover/focus; static in reduced-motion) */}
      <ArrowRight
        aria-hidden="true"
        strokeWidth={2}
        className={cn(
          "pointer-events-none absolute right-4 w-4 h-4 fill-none z-[2]",
          "motion-safe:group-hover:right-[-25%] motion-safe:group-focus-visible:right-[-25%]",
          "motion-safe:transition-all motion-safe:duration-700 motion-safe:ease-[cubic-bezier(0.34,1.56,0.64,1)]",
          "motion-reduce:transition-none",
          v.arrow
        )}
      />
    </>
  );

  if (href) {
    return (
      <a
        href={href}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener noreferrer" : undefined}
        onClick={onClick}
        className={baseClasses}
        {...rest}
      >
        {innerContent}
      </a>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={baseClasses}
      {...rest}
    >
      {innerContent}
    </button>
  );
}
