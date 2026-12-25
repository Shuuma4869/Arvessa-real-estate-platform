"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { sound } from "@/lib/sound";
import "./luxury-select.css";

export interface LuxuryOption {
  value: string;
  label: string;
  hint?: string;
}

export function LuxurySelect({
  value,
  onChange,
  options,
  ariaLabel,
  name,
  placeholder = "Chọn…",
  tone = "light",
  size = "md",
  className = "",
  disabled = false,
}: {
  value: string;
  onChange: (value: string) => void;
  options: LuxuryOption[];
  ariaLabel: string;
  name?: string;
  placeholder?: string;
  tone?: "light" | "dark";
  size?: "sm" | "md" | "lg";
  className?: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const current = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        sound("ui.close");
      }
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const choose = (val: string) => {
    onChange(val);
    setOpen(false);
    sound("ui.select");
  };

  return (
    <div
      ref={rootRef}
      className={`lux-select is-${tone} size-${size} ${open ? "is-open" : ""} ${disabled ? "is-disabled" : ""} ${className}`.trim()}
    >
      {/* Synchronized native select for forms & automated selectOption compatibility */}
      <select
        className="lux-select-native"
        aria-label={ariaLabel}
        name={name}
        value={value}
        disabled={disabled}
        tabIndex={-1}
        onChange={(e) => {
          onChange(e.target.value);
          sound("ui.select");
        }}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>

      <button
        type="button"
        className="lux-select-trigger"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => {
          if (disabled) return;
          const next = !open;
          setOpen(next);
          if (next) {
            setActiveIdx(Math.max(0, options.findIndex((o) => o.value === value)));
            sound("ui.open");
          } else {
            sound("ui.close");
          }
        }}
        onKeyDown={(e) => {
          if (disabled) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            if (!open) {
              setOpen(true);
              setActiveIdx(Math.max(0, options.findIndex((o) => o.value === value)));
            } else {
              setActiveIdx((i) => (i + 1) % options.length);
            }
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            if (open) {
              setActiveIdx((i) => (i - 1 + options.length) % options.length);
            }
          } else if (e.key === "Enter" && open && activeIdx >= 0) {
            e.preventDefault();
            choose(options[activeIdx].value);
          }
        }}
      >
        <span className="lux-select-value">{current?.label ?? placeholder}</span>
        <ChevronDown className="lux-select-chevron" size={16} aria-hidden="true" />
      </button>

      <div
        id={listId}
        role="listbox"
        aria-hidden={!open}
        className={`lux-select-menu ${open ? "is-open" : ""}`}
      >
        <div className="lux-select-scroll">
          {options.map((opt, idx) => {
            const selected = opt.value === value;
            const highlighted = idx === activeIdx;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={selected}
                tabIndex={open ? 0 : -1}
                className={`lux-select-option ${selected ? "is-selected" : ""} ${highlighted ? "is-active" : ""}`}
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => choose(opt.value)}
              >
                <span className="lux-opt-copy">
                  <span className="lux-opt-label">{opt.label}</span>
                  {opt.hint && <small>{opt.hint}</small>}
                </span>
                {selected && <Check size={15} className="lux-opt-check" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
