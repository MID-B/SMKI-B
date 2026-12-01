"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { Text, useUiText } from "@/components/language";

interface HistoryPaginationProps {
  total: number;
  page: number;
  perPage: number;
  onPageChange: (page: number) => void;
  onPerPageChange?: (perPage: number) => void;
  perPageOptions?: readonly number[];
  itemLabel?: string;
  className?: string;
}

type PageToken = number | "ellipsis-left" | "ellipsis-right";

export default function HistoryPagination({
  total,
  page,
  perPage,
  onPageChange,
  onPerPageChange,
  perPageOptions = [10, 20, 50, 100, 150],
  itemLabel = "items",
  className = "",
}: HistoryPaginationProps) {
  const t = useUiText();
  const [isPerPageOpen, setIsPerPageOpen] = useState(false);
  const [activeEllipsis, setActiveEllipsis] = useState<"ellipsis-left" | "ellipsis-right" | null>(null);
  const [jumpInput, setJumpInput] = useState("");
  const perPageRef = useRef<HTMLDivElement | null>(null);
  const jumpInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isPerPageOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (perPageRef.current && !perPageRef.current.contains(e.target as Node)) {
        setIsPerPageOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsPerPageOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isPerPageOpen]);

  useEffect(() => {
    if (activeEllipsis) {
      jumpInputRef.current?.focus();
    }
  }, [activeEllipsis]);

  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const from = total === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(page * perPage, total);

  const getVisibleTokens = (): PageToken[] => {
    // Tampil semua angka jika <= 5 halaman; baru pakai "..." jika > 5 halaman
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    if (page <= 3) {
      return [1, 2, 3, 4, "ellipsis-right", totalPages];
    }
    if (page >= totalPages - 2) {
      return [1, "ellipsis-left", totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    }
    return [1, "ellipsis-left", page - 1, page, page + 1, "ellipsis-right", totalPages];
  };

  const handleJumpSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const parsed = Number.parseInt(jumpInput.trim(), 10);
    if (!Number.isNaN(parsed)) {
      const target = Math.min(Math.max(1, parsed), totalPages);
      onPageChange(target);
    }
    setActiveEllipsis(null);
    setJumpInput("");
  };

  const tokens = getVisibleTokens();

  return (
    <div
      className={`flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 font-sans ${className}`}
      aria-label="Pagination Navigation"
    >
      {/* Kiri: Showing X–Y of Z & Per Page Selector */}
      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 sm:gap-3 text-[12px] text-slate-500">
        <div>
          <Text>Menampilkan</Text>{" "}
          <strong className="font-bold text-slate-800">
            {from}–{to}
          </strong>{" "}
          <Text>of</Text> {total} <Text dynamic>{itemLabel}</Text>
        </div>

        {onPerPageChange && (
          <div className="flex items-center gap-2">
            <span className="text-slate-300" aria-hidden="true">|</span>
            <span className="text-[12px] font-medium text-slate-600">
              <Text>per halaman</Text>
            </span>
            <div className="relative" ref={perPageRef}>
              <button
                type="button"
                onClick={() => setIsPerPageOpen((prev) => !prev)}
                aria-label={t("Jumlah baris per halaman")}
                aria-expanded={isPerPageOpen}
                aria-haspopup="listbox"
                className="h-8 bg-white border border-slate-200 rounded-xl px-2.5 text-xs font-medium text-slate-700 flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors hover:bg-slate-50 whitespace-nowrap"
              >
                <span>{perPage}</span>
                <ChevronDown
                  size={13}
                  className={`text-slate-400 transition-transform ${isPerPageOpen ? "rotate-180 text-blue-600" : ""}`}
                />
              </button>

              {isPerPageOpen && (
                <div
                  role="listbox"
                  aria-label={t("Jumlah baris per halaman")}
                  className="absolute bottom-full left-0 mb-1.5 w-24 bg-white border border-slate-200 rounded-xl shadow-lg z-30 p-1.5"
                >
                  {perPageOptions.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      role="option"
                      aria-selected={perPage === opt}
                      onClick={() => {
                        onPerPageChange(opt);
                        setIsPerPageOpen(false);
                      }}
                      className={`w-full text-left px-3 py-1.5 text-xs font-medium rounded-lg flex items-center justify-between transition-colors cursor-pointer ${
                        perPage === opt
                          ? "bg-blue-50 text-blue-600 font-bold"
                          : "text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <span>{opt}</span>
                      {perPage === opt && <Check size={13} className="text-blue-600" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Kanan: Kapsul Navigasi Halaman */}
      <nav
        className="relative flex max-w-full flex-wrap items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-1 shadow-2xs"
        aria-label={t("Halaman")}
      >
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label={t("Halaman sebelumnya")}
          className="grid size-6 place-items-center rounded-md text-[#1565d8] hover:bg-slate-50 disabled:text-slate-300 disabled:hover:bg-transparent transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        {tokens.map((token) => {
          if (token === "ellipsis-left" || token === "ellipsis-right") {
            if (activeEllipsis === token) {
              return (
                <form
                  key={token}
                  onSubmit={handleJumpSubmit}
                  className="relative inline-flex items-center gap-1 px-1"
                >
                  <span className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-md bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-white shadow-md">
                    Type a page number (1–{totalPages})
                  </span>
                  <input
                    ref={jumpInputRef}
                    type="text"
                    inputMode="numeric"
                    value={jumpInput}
                    onChange={(e) => setJumpInput(e.target.value.replace(/\D/g, ""))}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        setActiveEllipsis(null);
                        setJumpInput("");
                      }
                    }}
                    placeholder={`1–${totalPages}`}
                    title={`Type a page number (1–${totalPages})`}
                    aria-label={`Type a page number (1–${totalPages})`}
                    className="h-6 w-12 rounded-md border border-blue-400 bg-white px-1.5 text-center text-[12px] font-medium text-slate-800 outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  <button
                    type="submit"
                    aria-label="Go to page"
                    className="grid size-6 place-items-center rounded-full bg-[#1565d8] text-white hover:bg-blue-700 transition-colors cursor-pointer"
                  >
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </form>
              );
            }
            return (
              <button
                key={token}
                type="button"
                onClick={() => {
                  setActiveEllipsis(token);
                  setJumpInput("");
                }}
                title={`Type a page number (1–${totalPages})`}
                aria-label={`Jump to page (1–${totalPages})`}
                className="grid size-6 place-items-center rounded-full text-[12px] font-medium text-slate-500 hover:bg-slate-100 hover:text-[#1565d8] transition-colors cursor-pointer"
              >
                …
              </button>
            );
          }

          const isActive = token === page;
          return (
            <button
              key={token}
              type="button"
              onClick={() => onPageChange(token)}
              aria-current={isActive ? "page" : undefined}
              className={`grid size-6 place-items-center rounded-full text-[12px] transition-all cursor-pointer ${
                isActive
                  ? "!bg-[#1565d8] !text-white font-semibold shadow-2xs"
                  : "text-slate-600 hover:text-[#1565d8] hover:bg-slate-50 font-medium"
              }`}
            >
              {token}
            </button>
          );
        })}

        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label={t("Halaman berikutnya")}
          className="grid size-6 place-items-center rounded-md text-[#1565d8] hover:bg-slate-50 disabled:text-slate-300 disabled:hover:bg-transparent transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </nav>
    </div>
  );
}
