import React, { useEffect, useId, useRef, useState } from "react";
import { GLOSSARY } from "@/copy/en";

export interface TermProps {
  id: keyof typeof GLOSSARY;
  label: string;
}

export function Term({ id, label }: TermProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const popId = useId();
  const explanation = GLOSSARY[id];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <span className="term-wrap" ref={wrapRef}>
      <button
        ref={btnRef}
        type="button"
        className="term-btn"
        aria-expanded={open}
        aria-describedby={open ? popId : undefined}
        onClick={() => setOpen(v => !v)}
      >
        {label}
      </button>
      {open && (
        <span id={popId} role="tooltip" className="term-popover">
          {explanation}
        </span>
      )}
    </span>
  );
}
