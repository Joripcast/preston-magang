"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Copy,
  Home,
  LogOut,
  Moon,
  Search,
  Settings,
  Sun,
  X,
} from "lucide-react";

export interface QuickCommandItem {
  id: string;
  label: string;
  subtitle: string;
  group: "Navigasi" | "Aksi Cepat";
  keywords?: string;
  onSelect: () => void;
  icon?: "home" | "theme-dark" | "theme-light" | "settings" | "copy" | "logout";
}

interface QuickCommandModalProps {
  open: boolean;
  darkMode: boolean;
  onClose: () => void;
  items: QuickCommandItem[];
}

export function QuickCommandModal({
  open,
  darkMode,
  onClose,
  items,
}: QuickCommandModalProps) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        (item.keywords?.toLowerCase().includes(q) ?? false)
    );
  }, [items, query]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActiveIndex(0);
    const id = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(id);
  }, [open]);

  useEffect(() => {
    if (activeIndex >= filtered.length) {
      setActiveIndex(0);
    }
  }, [filtered.length, activeIndex]);

  if (!open) return null;

  function renderIcon(item: QuickCommandItem) {
    const cls = "w-4 h-4 shrink-0";
    switch (item.icon) {
      case "home":
        return <Home className={cls} />;
      case "theme-dark":
        return <Moon className={cls} />;
      case "theme-light":
        return <Sun className={cls} />;
      case "settings":
        return <Settings className={cls} />;
      case "copy":
        return <Copy className={cls} />;
      case "logout":
        return <LogOut className={cls} />;
      default:
        return <ArrowRight className={cls} />;
    }
  }

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-[#0F172A]/45 animate-fade-in"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Navigasi & Aksi Cepat"
        className="w-full max-w-[540px] rounded-[20px] bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] shadow-2xl overflow-hidden animate-modal-in"
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#E2E8F0] dark:border-[#334155]">
          <Search className="w-4 h-4 text-[#088491] dark:text-[#22D3EE] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                onClose();
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                if (filtered.length > 0) {
                  setActiveIndex((prev) => (prev + 1) % filtered.length);
                }
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                if (filtered.length > 0) {
                  setActiveIndex(
                    (prev) => (prev - 1 + filtered.length) % filtered.length
                  );
                }
              } else if (e.key === "Enter" && filtered[activeIndex]) {
                e.preventDefault();
                filtered[activeIndex].onSelect();
                onClose();
              }
            }}
            placeholder="Cari halaman, Kanban, Analitik, atau aksi cepat..."
            className="w-full bg-transparent text-[13.5px] font-medium text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-7 h-7 rounded-[10px] flex items-center justify-center text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[340px] overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-[13px] text-[#64748B] dark:text-[#94A3B8]">
              Tidak ada menu atau aksi yang cocok dengan &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filtered.map((item, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    item.onSelect();
                    onClose();
                  }}
                  className={`w-full text-left flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-[14px] transition cursor-pointer ${
                    selected
                      ? "bg-[#ECFEFF] dark:bg-[#1E293B] border border-[#A5F3FC] dark:border-[#22D3EE]/50"
                      : "border border-transparent hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/60"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0 ${
                        selected
                          ? "bg-[#088491] text-white"
                          : "bg-[#F1F5F9] dark:bg-[#1E293B] text-[#088491] dark:text-[#22D3EE]"
                      }`}
                    >
                      {renderIcon(item)}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13px] font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                        {item.label}
                      </div>
                      <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono-code font-semibold px-2 py-0.5 rounded-full bg-[#F1F5F9] dark:bg-[#0B1120] text-[#475569] dark:text-[#94A3B8] shrink-0">
                    {item.group}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] flex items-center justify-between text-[11px] text-[#64748B] dark:text-[#94A3B8]">
          <span>
            Tema aktif: <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{darkMode ? "Dark" : "Light"}</strong>
          </span>
          <span className="font-mono-code">↑↓ pilih · Enter buka · Esc tutup</span>
        </div>
      </div>
    </div>
  );
}
