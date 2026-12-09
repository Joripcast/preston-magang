"use client";

import { useEffect, useRef, useState } from "react";
import { Pipette } from "lucide-react";
import { getContrastTextColor, isValidHex } from "@/lib/color-contrast";

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function hexToHsv(hex: string): { h: number; s: number; v: number } {
  const clean = isValidHex(hex) ? hex : "#088491";
  const r = parseInt(clean.slice(1, 3), 16) / 255;
  const g = parseInt(clean.slice(3, 5), 16) / 255;
  const b = parseInt(clean.slice(5, 7), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;

  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  const s = max === 0 ? 0 : d / max;
  const v = max;
  return { h, s, v };
}

function hsvToHex(h: number, s: number, v: number): string {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0;
  let g = 0;
  let b = 0;

  if (h >= 0 && h < 60) [r, g, b] = [c, x, 0];
  else if (h >= 60 && h < 120) [r, g, b] = [x, c, 0];
  else if (h >= 120 && h < 180) [r, g, b] = [0, c, x];
  else if (h >= 180 && h < 240) [r, g, b] = [0, x, c];
  else if (h >= 240 && h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  const toHex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function HexColorPicker({
  value,
  category,
  disabled,
  presets,
  onChange,
}: {
  value: string;
  category: string;
  disabled?: boolean;
  presets: string[];
  onChange: (hex: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [hsv, setHsv] = useState(() => hexToHsv(value));
  const svRef = useRef<HTMLDivElement>(null);
  const hueRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const valid = isValidHex(value);
  const displayHex = valid ? value.toUpperCase() : "#088491";
  const badgeFg = getContrastTextColor(displayHex);

  // Sync internal HSV when external value changes (e.g. preset click or typing)
  useEffect(() => {
    if (isValidHex(value)) {
      const next = hexToHsv(value);
      setHsv((cur) => {
        // Preserve hue if color is grayscale (s === 0) so hue slider doesn't jump
        if (next.s === 0) return { ...next, h: cur.h };
        return next;
      });
    }
  }, [value]);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  function updateSvFromPointer(clientX: number, clientY: number) {
    const el = svRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const s = clamp((clientX - rect.left) / rect.width, 0, 1);
    const v = clamp(1 - (clientY - rect.top) / rect.height, 0, 1);
    const nextHsv = { ...hsv, s, v };
    setHsv(nextHsv);
    onChange(hsvToHex(nextHsv.h, nextHsv.s, nextHsv.v));
  }

  function updateHueFromPointer(clientX: number) {
    const el = hueRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const h = clamp(((clientX - rect.left) / rect.width) * 360, 0, 359.9);
    const nextHsv = { ...hsv, h };
    setHsv(nextHsv);
    onChange(hsvToHex(nextHsv.h, nextHsv.s, nextHsv.v));
  }

  return (
    <div
      ref={containerRef}
      className="bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-[15px] p-4 space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
          Warna Balok HEX (#RRGGBB)
        </label>
        <span
          className="px-3 py-1 rounded-[8px] text-xs font-bold font-mono-code transition-colors"
          style={{
            backgroundColor: displayHex,
            color: badgeFg,
          }}
        >
          {category || "Preview"} ({valid ? value.toUpperCase() : "Invalid"})
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={disabled}
          onClick={() => !disabled && setOpen((v) => !v)}
          aria-label="Buka pemilih warna draggable"
          title="Klik untuk buka spektrum warna draggable"
          className="btn-tactile inline-flex items-center gap-1.5 h-10 px-3 rounded-[15px] border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#0F172A] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] disabled:opacity-60 cursor-pointer"
        >
          <span
            className="w-4 h-4 rounded-full border border-[#CBD5E1] shrink-0"
            style={{ backgroundColor: displayHex }}
          />
          <Pipette className="w-3.5 h-3.5 text-[#088491] dark:text-[#22D3EE]" />
        </button>

        <input
          type="text"
          disabled={disabled}
          value={value}
          onFocus={() => !disabled && setOpen(true)}
          onClick={() => !disabled && setOpen(true)}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          placeholder="#088491"
          className="w-32 h-10 rounded-[15px] border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#0F172A] px-3 text-xs font-mono-code font-bold text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#088491] focus:outline-none"
        />

        {presets.map((hex) => (
          <button
            key={hex}
            type="button"
            disabled={disabled}
            onClick={() => onChange(hex)}
            aria-label={`Pilih warna ${hex}`}
            className={`w-7 h-7 rounded-full border transition-transform hover:scale-110 cursor-pointer ${
              displayHex === hex
                ? "border-[#0F172A] dark:border-white ring-2 ring-[#088491]"
                : "border-[#CBD5E1]"
            }`}
            style={{ backgroundColor: hex }}
          />
        ))}
      </div>

      {open && !disabled ? (
        <div className="animate-modal-in pt-2 space-y-3 border-t border-[#E2E8F0] dark:border-[#334155]">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#334155] dark:text-[#CBD5E1]">
            <span>Seret kursor pada area warna untuk mengubah HEX otomatis</span>
            <span className="font-mono-code font-bold text-[#088491] dark:text-[#22D3EE]">
              {displayHex}
            </span>
          </div>

          {/* Draggable 2D Saturation / Value Spectrum */}
          <div
            ref={svRef}
            role="slider"
            aria-label="Pemilih saturasi dan kecerahan warna"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(hsv.s * 100)}
            aria-valuetext={displayHex}
            tabIndex={0}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              updateSvFromPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (e.buttons !== 1 && e.pressure === 0) return;
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                updateSvFromPointer(e.clientX, e.clientY);
              }
            }}
            className="relative w-full h-36 rounded-[12px] overflow-hidden border border-[#CBD5E1] dark:border-[#475569] cursor-crosshair select-none touch-none"
            style={{
              backgroundColor: `hsl(${hsv.h}, 100%, 50%)`,
              backgroundImage:
                "linear-gradient(to top, #000000, transparent), linear-gradient(to right, #ffffff, transparent)",
            }}
          >
            <div
              className="pointer-events-none absolute w-4 h-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md ring-1 ring-black/40"
              style={{
                left: `${hsv.s * 100}%`,
                top: `${(1 - hsv.v) * 100}%`,
                backgroundColor: displayHex,
              }}
            />
          </div>

          {/* Draggable Hue Spectrum Bar */}
          <div
            ref={hueRef}
            role="slider"
            aria-label="Pemilih spektrum hue warna"
            aria-valuemin={0}
            aria-valuemax={360}
            aria-valuenow={Math.round(hsv.h)}
            tabIndex={0}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              updateHueFromPointer(e.clientX);
            }}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                updateHueFromPointer(e.clientX);
              }
            }}
            className="relative w-full h-4 rounded-full border border-[#CBD5E1] dark:border-[#475569] cursor-ew-resize select-none touch-none"
            style={{
              background:
                "linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)",
            }}
          >
            <div
              className="pointer-events-none absolute top-1/2 w-4 h-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white border-2 border-[#0F172A] shadow"
              style={{ left: `${(hsv.h / 360) * 100}%` }}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
