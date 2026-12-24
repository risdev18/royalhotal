"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  QrCode,
  LayoutDashboard,
  ChefHat,
  BellRing,
  Home,
  X,
  ChevronRight,
  Store,
  Sparkles,
  ChevronUp,
} from "lucide-react";

export interface DemoTableSummary {
  id: string;
  table_number: number;
  label: string;
  zone: string;
  qr_token: string;
}

export function DemoBar({
  tables = [],
  currentRoute = "home",
}: {
  tables?: DemoTableSummary[];
  currentRoute?: "home" | "demo" | "menu" | "admin" | "kitchen" | "waiter";
}) {
  const [expanded, setExpanded] = useState(false);
  const [qrPickerOpen, setQrPickerOpen] = useState(false);

  return (
    <>
      {/* Sleek Floating OMBRIX Demo Switcher (Bottom-Right, avoids mobile cart bar on menu route) */}
      <div
        className={`fixed right-3 z-50 flex flex-col items-end gap-2 ${
          currentRoute === "menu" ? "bottom-20 sm:bottom-4" : "bottom-3 sm:bottom-4"
        }`}
      >
        {expanded && (
          <div className="w-72 border border-[#C5A46D]/40 bg-[#120E0B]/95 p-4 shadow-2xl backdrop-blur-md text-xs space-y-3">
            <div className="flex items-center justify-between border-b border-[#C5A46D]/20 pb-2">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C5A46D]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#C5A46D] animate-pulse" />
                DEMO MODE · SAMPLE DATA
              </span>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="text-[#D9CCBA] hover:text-white cursor-pointer"
                aria-label="Collapse demo switcher"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <Link
                href="/"
                onClick={() => setExpanded(false)}
                className={`flex items-center gap-1.5 px-2.5 py-2 border transition ${
                  currentRoute === "home"
                    ? "border-[#C5A46D] bg-[#C5A46D] text-[#171615] font-semibold"
                    : "border-[#C5A46D]/25 text-[#D9CCBA] hover:border-[#C5A46D]"
                }`}
              >
                <Home className="h-3.5 w-3.5" />
                <span>Customer</span>
              </Link>
              <Link
                href="/demo"
                onClick={() => setExpanded(false)}
                className={`flex items-center gap-1.5 px-2.5 py-2 border transition ${
                  currentRoute === "demo"
                    ? "border-[#C5A46D] bg-[#C5A46D] text-[#171615] font-semibold"
                    : "border-[#C5A46D]/25 text-[#D9CCBA] hover:border-[#C5A46D]"
                }`}
              >
                <Store className="h-3.5 w-3.5" />
                <span>Owner Demo</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setExpanded(false);
                  setQrPickerOpen(true);
                }}
                className={`flex items-center gap-1.5 px-2.5 py-2 border transition cursor-pointer ${
                  currentRoute === "menu"
                    ? "border-[#C5A46D] bg-[#C5A46D] text-[#171615] font-semibold"
                    : "border-[#C5A46D]/25 text-[#D9CCBA] hover:border-[#C5A46D]"
                }`}
              >
                <QrCode className="h-3.5 w-3.5" />
                <span>25 Table QRs</span>
              </button>
              <Link
                href="/admin"
                onClick={() => setExpanded(false)}
                className={`flex items-center gap-1.5 px-2.5 py-2 border transition ${
                  currentRoute === "admin"
                    ? "border-[#C5A46D] bg-[#C5A46D] text-[#171615] font-semibold"
                    : "border-[#C5A46D]/25 text-[#D9CCBA] hover:border-[#C5A46D]"
                }`}
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span>Admin</span>
              </Link>
              <Link
                href="/kitchen"
                onClick={() => setExpanded(false)}
                className={`flex items-center gap-1.5 px-2.5 py-2 border transition ${
                  currentRoute === "kitchen"
                    ? "border-[#C5A46D] bg-[#C5A46D] text-[#171615] font-semibold"
                    : "border-[#C5A46D]/25 text-[#D9CCBA] hover:border-[#C5A46D]"
                }`}
              >
                <ChefHat className="h-3.5 w-3.5" />
                <span>Kitchen</span>
              </Link>
              <Link
                href="/waiter"
                onClick={() => setExpanded(false)}
                className={`flex items-center gap-1.5 px-2.5 py-2 border transition ${
                  currentRoute === "waiter"
                    ? "border-[#C5A46D] bg-[#C5A46D] text-[#171615] font-semibold"
                    : "border-[#C5A46D]/25 text-[#D9CCBA] hover:border-[#C5A46D]"
                }`}
              >
                <BellRing className="h-3.5 w-3.5" />
                <span>Waiter</span>
              </Link>
            </div>
          </div>
        )}

        <div className="flex items-center border border-[#C5A46D]/50 bg-[#120E0B]/90 backdrop-blur-md shadow-xl text-[11px]">
          <Link
            href="/"
            className={`px-3 py-2 transition ${
              currentRoute === "home"
                ? "bg-[#C5A46D] text-[#171615] font-bold"
                : "text-[#D9CCBA] hover:text-[#C5A46D]"
            }`}
          >
            Customer View
          </Link>
          <Link
            href="/demo"
            className={`px-3 py-2 transition ${
              currentRoute === "demo"
                ? "bg-[#C5A46D] text-[#171615] font-bold"
                : "text-[#D9CCBA] hover:text-[#C5A46D]"
            }`}
          >
            Shop Owner
          </Link>
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            className="flex items-center gap-1 border-l border-[#C5A46D]/30 px-2.5 py-2 text-[#C5A46D] hover:bg-[#C5A46D]/10 cursor-pointer"
            title="OMBRIX Demo Controls"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <ChevronUp
              className={`h-3.5 w-3.5 transition-transform ${
                expanded ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {qrPickerOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl border border-[#C5A46D]/30 bg-[#171615] p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#C5A46D]/20 pb-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#C5A46D]">
                  QR Table Simulator (25 Tables)
                </p>
                <h3 className="font-serif text-2xl text-[#F5F0E8] mt-1">
                  Select a Table to Scan QR Menu
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setQrPickerOpen(false)}
                className="p-1.5 text-[#D9CCBA] hover:text-white cursor-pointer"
                aria-label="Close table selector"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 grid max-h-[60vh] grid-cols-2 gap-2.5 overflow-y-auto sm:grid-cols-5">
              {tables.length === 0 ? (
                <p className="col-span-full py-6 text-center text-sm text-[#D9CCBA]">
                  Visit{" "}
                  <Link href="/admin" className="underline text-[#C5A46D]">
                    Admin Dashboard → QR Tables
                  </Link>{" "}
                  to inspect all 25 table QR codes.
                </p>
              ) : (
                tables.map((t) => (
                  <Link
                    key={t.id}
                    href={`/menu/the-royal-family/t/${t.qr_token}`}
                    onClick={() => setQrPickerOpen(false)}
                    className="group flex flex-col justify-between border border-[#C5A46D]/20 bg-[#211812] p-3 transition hover:border-[#C5A46D] hover:bg-[#2a1f18]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-serif text-lg text-[#F5F0E8] group-hover:text-[#C5A46D]">
                        {t.label}
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 text-[#C5A46D]/60 group-hover:translate-x-0.5 transition" />
                    </div>
                    <span className="mt-1 text-[10px] uppercase tracking-wider text-[#D9CCBA]/60">
                      {t.zone}
                    </span>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
