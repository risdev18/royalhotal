"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { jsPDF } from "jspdf";
import {
  LayoutDashboard,
  Grid,
  ClipboardList,
  QrCode,
  Utensils,
  CalendarDays,
  RotateCcw,
  LogOut,
  Download,
  RefreshCw,
  Volume2,
  VolumeX,
  FileText,
  X,
  CheckCircle2,
  MessageCircle,
} from "lucide-react";
import { DemoBar } from "./DemoBar";
import { StaffLoginCard } from "./StaffLoginCard";

type TabId = "overview" | "tables" | "orders" | "qr" | "menu" | "reservations";

interface TableRow {
  id: string;
  table_number: number;
  label: string;
  capacity: number;
  zone: string;
  qr_token: string;
  is_active: number;
  active_session_id: string | null;
  session_status: string | null;
  invoice_id: string | null;
  invoice_number: string | null;
  invoice_subtotal: number | null;
  invoice_discount: number | null;
  invoice_tax: number | null;
  invoice_service_charge: number | null;
  invoice_total: number | null;
  invoice_paid: number | null;
  invoice_status: string | null;
  order_count: number;
  latest_order_status: string | null;
}

interface OrderRow {
  id: string;
  order_number: string;
  batch_number: number;
  table_label: string;
  table_zone: string;
  status: string;
  subtotal: number;
  tax_amount: number;
  service_charge: number;
  total_amount: number;
  created_at: string;
  items: {
    id: string;
    item_name: string;
    quantity: number;
    variant_name?: string;
    line_total: number;
    addons?: { addon_name: string }[];
  }[];
}

export function AdminDashboard() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [data, setData] = useState<{
    restaurant: Record<string, unknown>;
    user: { name: string; role: string; email: string };
    kpis: Record<string, number>;
    tables: TableRow[];
    orders: OrderRow[];
    reservations: Record<string, unknown>[];
    menu: { items: Record<string, unknown>[] };
  } | null>(null);

  const [tab, setTab] = useState<TabId>("overview");
  const [soundOn, setSoundOn] = useState(true);
  const [qrImages, setQrImages] = useState<Record<string, string>>({});
  const [selectedTable, setSelectedTable] = useState<TableRow | null>(null);
  const [sessionDetails, setSessionDetails] = useState<Record<string, unknown> | null>(null);

  // Billing modal state
  const [discountInput, setDiscountInput] = useState("");
  const [payAmountInput, setPayAmountInput] = useState("");
  const [payMethod, setPayMethod] = useState<"UPI" | "CASH" | "CARD" | "ONLINE">("UPI");
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    const res = await fetch("/api/admin/overview");
    if (res.status === 401) {
      setAuthed(false);
      return;
    }
    if (res.ok) {
      const json = await res.json();
      setData(json);
      setAuthed(true);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  // Live SSE updates
  useEffect(() => {
    if (!data?.restaurant?.id) return;
    const es = new EventSource(`/api/events?restaurantId=${data.restaurant.id}`);
    es.onmessage = (ev) => {
      try {
        const parsed = JSON.parse(ev.data);
        if (parsed.type && parsed.type !== "CONNECTED") {
          loadOverview();
          if (parsed.type === "ORDER_CREATED" && soundOn) {
            try {
              const ctx = new AudioContext();
              const osc = ctx.createOscillator();
              osc.frequency.value = 660;
              osc.connect(ctx.destination);
              osc.start();
              osc.stop(ctx.currentTime + 0.14);
            } catch {
              // ignore audio policy
            }
          }
        }
      } catch {
        // ignore
      }
    };
    return () => es.close();
  }, [data?.restaurant?.id, loadOverview, soundOn]);

  // Generate QR data URLs when QR tab is opened
  useEffect(() => {
    if (tab !== "qr" || !data?.tables) return;
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const slug = String(data.restaurant.slug || "the-royal-family");
    Promise.all(
      data.tables.map(async (t) => {
        const url = `${origin}/menu/${slug}/t/${t.qr_token}`;
        const img = await QRCode.toDataURL(url, { width: 220, margin: 1 });
        return [t.id, img] as const;
      })
    ).then((entries) => {
      setQrImages(Object.fromEntries(entries));
    });
  }, [tab, data?.tables, data?.restaurant?.slug]);

  async function openTableBilling(tbl: TableRow) {
    setSelectedTable(tbl);
    setSessionDetails(null);
    if (tbl.active_session_id) {
      const res = await fetch(`/api/admin/sessions/${tbl.active_session_id}`);
      if (res.ok) {
        const d = await res.json();
        setSessionDetails(d);
        const due = Math.max(
          0,
          Number(d.invoice?.total_amount || 0) - Number(d.invoice?.paid_amount || 0)
        );
        setPayAmountInput(due > 0 ? String(due) : "");
      }
    }
  }

  async function updateOrderStatus(orderId: string, status: string, reason?: string) {
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, reason }),
    });
    if (res.ok) {
      setToast(`Order updated to ${status}`);
      loadOverview();
    }
  }

  async function handlePaymentOrDiscount(applyDiscountOnly = false) {
    if (!selectedTable?.active_session_id) return;
    const payload: Record<string, unknown> = { action: "PAY_OR_DISCOUNT" };
    if (discountInput !== "") {
      payload.discountAmount = Number(discountInput);
      payload.discountReason = "Admin courtesy discount";
    }
    if (!applyDiscountOnly && Number(payAmountInput) > 0) {
      payload.paymentAmount = Number(payAmountInput);
      payload.method = payMethod;
      payload.referenceCode = `REF-${Date.now().toString().slice(-6)}`;
    }
    const res = await fetch(`/api/admin/sessions/${selectedTable.active_session_id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const updated = await res.json();
      setSessionDetails(updated);
      setToast("Billing updated successfully");
      loadOverview();
    }
  }

  async function handleCloseSession() {
    if (!selectedTable?.active_session_id) return;
    const res = await fetch(`/api/admin/sessions/${selectedTable.active_session_id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "CLOSE_SESSION" }),
    });
    if (res.ok) {
      setSelectedTable(null);
      setSessionDetails(null);
      setToast("Table session closed & table released!");
      loadOverview();
    }
  }

  function downloadPdfInvoice() {
    if (!selectedTable || !sessionDetails || !data) return;
    const inv = sessionDetails.invoice as Record<string, unknown>;
    const orders = (sessionDetails.orders || []) as OrderRow[];
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text(String(data.restaurant.name), 14, 20);
    doc.setFontSize(10);
    doc.text(String(data.restaurant.address), 14, 27);
    doc.text(`Phone: ${data.restaurant.phone}`, 14, 33);
    doc.line(14, 37, 196, 37);

    doc.setFontSize(12);
    doc.text(`Invoice: ${inv.invoice_number}`, 14, 45);
    doc.text(`Table: ${selectedTable.label} (${selectedTable.zone})`, 14, 52);

    let y = 64;
    doc.setFontSize(10);
    orders.forEach((o) => {
      doc.text(`${o.order_number} (Batch #${o.batch_number}) - ${o.status}`, 14, y);
      y += 6;
      o.items.forEach((it) => {
        doc.text(`  ${it.quantity}x ${it.item_name}`, 16, y);
        doc.text(`INR ${it.line_total}`, 170, y);
        y += 5;
      });
      y += 2;
    });

    doc.line(14, y, 196, y);
    y += 8;
    doc.text(`Subtotal: INR ${inv.subtotal}`, 140, y);
    y += 6;
    doc.text(`Discount: -INR ${inv.discount_amount}`, 140, y);
    y += 6;
    doc.text(`GST: INR ${inv.tax_amount}`, 140, y);
    y += 6;
    doc.text(`Service Charge: INR ${inv.service_charge}`, 140, y);
    y += 8;
    doc.setFontSize(12);
    doc.text(`TOTAL: INR ${inv.total_amount}`, 140, y);
    doc.save(`${inv.invoice_number}.pdf`);
  }

  async function downloadAllQrPdf() {
    if (!data?.tables) return;
    const origin = window.location.origin;
    const slug = String(data.restaurant.slug);
    const doc = new jsPDF();
    for (let i = 0; i < data.tables.length; i++) {
      const t = data.tables[i];
      const col = i % 2;
      const row = Math.floor((i % 4) / 2);
      if (i > 0 && i % 4 === 0) doc.addPage();
      const x = 15 + col * 95;
      const y = 15 + row * 135;

      doc.setDrawColor(197, 164, 109);
      doc.rect(x, y, 85, 125);
      doc.setFontSize(10);
      doc.text(String(data.restaurant.name).toUpperCase(), x + 42.5, y + 12, {
        align: "center",
      });
      doc.setFontSize(16);
      doc.text(t.label.toUpperCase(), x + 42.5, y + 24, { align: "center" });
      const qrData = await QRCode.toDataURL(`${origin}/menu/${slug}/t/${t.qr_token}`, {
        width: 240,
        margin: 1,
      });
      doc.addImage(qrData, "PNG", x + 15, y + 32, 55, 55);
      doc.setFontSize(9);
      doc.text("SCAN TO VIEW MENU & ORDER", x + 42.5, y + 100, { align: "center" });
      doc.setFontSize(8);
      doc.text(t.zone, x + 42.5, y + 108, { align: "center" });
    }
    doc.save("The-Royal-Family-25-Table-QRs.pdf");
  }

  async function handleDemoReset() {
    const res = await fetch("/api/admin/demo-reset", { method: "POST" });
    if (res.ok) {
      setResetConfirmOpen(false);
      setToast("Demo data restored to initial 25 tables & sample orders!");
      loadOverview();
    }
  }

  if (authed === false) {
    return (
      <div className="min-h-screen bg-[#171615]">
        <DemoBar currentRoute="admin" />
        <div className="px-4 py-8">
          <StaffLoginCard title="Admin & Billing Login" onSuccess={loadOverview} />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#171615] text-[#D9CCBA]">
        <DemoBar currentRoute="admin" />
        <div className="p-12 text-center text-sm">Loading OMBRIX Admin Console...</div>
      </div>
    );
  }

  const sym = String(data.restaurant.currency_symbol || "₹");

  return (
    <div className="min-h-screen bg-[#171615] text-[#F5F0E8]">
      <DemoBar tables={data.tables} currentRoute="admin" />

      {/* Top Admin Header */}
      <div className="border-b border-[#C5A46D]/20 bg-[#211812] px-6 py-4">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.25em] text-[#C5A46D]">
              {String(data.restaurant.name)} · Admin OS
            </p>
            <h1 className="font-serif text-2xl md:text-3xl text-[#F5F0E8]">
              Live Operations &amp; Billing
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSoundOn((s) => !s)}
              className="inline-flex items-center gap-1.5 border border-[#C5A46D]/30 px-3 py-2 text-xs text-[#D9CCBA] cursor-pointer"
            >
              {soundOn ? <Volume2 className="h-4 w-4 text-[#C5A46D]" /> : <VolumeX className="h-4 w-4" />}
              <span>Alerts</span>
            </button>

            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 border border-amber-500/40 px-3 py-2 text-xs text-amber-300 hover:bg-amber-500/10 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Demo Data</span>
            </button>

            <button
              type="button"
              onClick={async () => {
                await fetch("/api/auth/session", { method: "DELETE" });
                setAuthed(false);
              }}
              className="inline-flex items-center gap-1.5 border border-[#C5A46D]/30 px-3 py-2 text-xs text-[#D9CCBA] hover:text-white cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto mt-4 flex max-w-7xl gap-2 overflow-x-auto">
          {[
            { id: "overview" as const, label: "Overview", icon: LayoutDashboard },
            { id: "tables" as const, label: "Live 25 Tables", icon: Grid },
            { id: "orders" as const, label: "Orders", icon: ClipboardList },
            { id: "qr" as const, label: "QR Codes & Print", icon: QrCode },
            { id: "menu" as const, label: "Menu", icon: Utensils },
            { id: "reservations" as const, label: "Reservations", icon: CalendarDays },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs uppercase tracking-wider whitespace-nowrap transition cursor-pointer ${
                  active
                    ? "bg-[#C5A46D] text-[#171615] font-bold"
                    : "text-[#D9CCBA] hover:text-[#C5A46D]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <main className="mx-auto max-w-7xl p-6">
        {toast && (
          <div className="mb-5 flex items-center justify-between border border-emerald-500/40 bg-emerald-950/50 px-4 py-3 text-sm text-emerald-200">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              {toast}
            </span>
            <button type="button" onClick={() => setToast(null)} className="text-xs underline cursor-pointer">
              Close
            </button>
          </div>
        )}

        {/* TAB: OVERVIEW */}
        {tab === "overview" && (
          <div className="space-y-8">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Today's Revenue", value: `${sym}${Math.round(data.kpis.revenue)}` },
                { label: "Total Orders", value: data.kpis.ordersCount },
                { label: "Active Tables", value: `${data.kpis.activeTables} / ${data.tables.length}` },
                { label: "Pending Payments", value: `${sym}${Math.round(data.kpis.pendingPayments)}` },
                { label: "New Orders", value: data.kpis.pendingOrders },
                { label: "Preparing", value: data.kpis.preparingOrders },
                { label: "Ready to Serve", value: data.kpis.readyOrders },
                { label: "Reservations", value: data.kpis.reservationsCount },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="border border-[#C5A46D]/20 bg-[#211812] p-5"
                >
                  <p className="text-[11px] uppercase tracking-[0.2em] text-[#C5A46D]">
                    {kpi.label}
                  </p>
                  <p className="mt-2 font-serif text-3xl text-[#F5F0E8]">{kpi.value}</p>
                </div>
              ))}
            </div>

            <div className="border border-[#C5A46D]/20 bg-[#211812] p-6">
              <h2 className="font-serif text-2xl text-[#F5F0E8] mb-4">
                Order Pipeline Distribution
              </h2>
              <div className="space-y-3">
                {[
                  { label: "New", count: data.kpis.pendingOrders, color: "bg-amber-400" },
                  { label: "Preparing", count: data.kpis.preparingOrders, color: "bg-sky-400" },
                  { label: "Ready", count: data.kpis.readyOrders, color: "bg-emerald-400" },
                  { label: "Served", count: data.kpis.completedOrders, color: "bg-[#C5A46D]" },
                ].map((bar) => {
                  const pct = Math.min(
                    100,
                    Math.round((bar.count / Math.max(1, data.kpis.ordersCount)) * 100)
                  );
                  return (
                    <div key={bar.label} className="space-y-1">
                      <div className="flex justify-between text-xs text-[#D9CCBA]">
                        <span>{bar.label}</span>
                        <span>{bar.count} orders ({pct}%)</span>
                      </div>
                      <div className="h-2 w-full bg-[#171615]">
                        <div className={`h-2 ${bar.color}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB: LIVE 25 TABLES */}
        {tab === "tables" && (
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
            {data.tables.map((t) => {
              const occupied = Boolean(t.active_session_id);
              const badge = !occupied
                ? "AVAILABLE"
                : t.session_status === "BILL_REQUESTED"
                ? "BILL REQUESTED"
                : t.latest_order_status || t.session_status;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => openTableBilling(t)}
                  className={`border p-4 text-left transition cursor-pointer ${
                    t.session_status === "BILL_REQUESTED"
                      ? "border-amber-400 bg-amber-950/30"
                      : occupied
                      ? "border-[#C5A46D] bg-[#211812]"
                      : "border-[#C5A46D]/15 bg-[#171615] hover:border-[#C5A46D]/45"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-serif text-xl text-[#F5F0E8]">{t.label}</span>
                    <span className="text-[10px] text-[#D9CCBA]/60">{t.capacity}P</span>
                  </div>
                  <p className="text-[10px] uppercase tracking-wider text-[#D9CCBA]/60">
                    {t.zone}
                  </p>
                  <div className="mt-3">
                    <span
                      className={`inline-block px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        occupied
                          ? "bg-[#C5A46D] text-[#171615]"
                          : "bg-emerald-950 text-emerald-300"
                      }`}
                    >
                      {badge}
                    </span>
                  </div>
                  {occupied && (
                    <div className="mt-3 flex items-center justify-between border-t border-[#C5A46D]/15 pt-2 text-xs">
                      <span className="text-[#D9CCBA]">{t.order_count} batches</span>
                      <span className="font-semibold text-[#C5A46D]">
                        {sym}
                        {t.invoice_total ?? 0}
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* TAB: ORDERS */}
        {tab === "orders" && (
          <div className="space-y-4">
            {data.orders.map((o) => (
              <div
                key={o.id}
                className="border border-[#C5A46D]/20 bg-[#211812] p-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-serif text-2xl text-[#F5F0E8]">
                      {o.order_number}
                    </span>
                    <span className="bg-[#C5A46D] px-2 py-0.5 text-[10px] font-bold uppercase text-[#171615]">
                      {o.table_label}
                    </span>
                    <span className="border border-[#C5A46D]/40 px-2 py-0.5 text-[10px] uppercase text-[#C5A46D]">
                      Batch #{o.batch_number}
                    </span>
                    <span className="border border-white/20 px-2 py-0.5 text-[10px] uppercase">
                      {o.status}
                    </span>
                  </div>
                  <div className="mt-2 text-sm text-[#D9CCBA] space-y-0.5">
                    {o.items.map((it) => (
                      <div key={it.id}>
                        {it.quantity}× {it.item_name}
                        {it.variant_name ? ` (${it.variant_name})` : ""} — {sym}
                        {it.line_total}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="mr-3 font-serif text-xl text-[#C5A46D]">
                    {sym}
                    {o.total_amount}
                  </span>
                  {o.status === "NEW" && (
                    <>
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(o.id, "ACCEPTED")}
                        className="bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(o.id, "REJECTED", "Item unavailable")}
                        className="bg-red-700 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                      >
                        Reject
                      </button>
                    </>
                  )}
                  {(o.status === "ACCEPTED" || o.status === "NEW") && (
                    <button
                      type="button"
                      onClick={() => updateOrderStatus(o.id, "PREPARING")}
                      className="bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                    >
                      Preparing
                    </button>
                  )}
                  {o.status === "PREPARING" && (
                    <button
                      type="button"
                      onClick={() => updateOrderStatus(o.id, "READY")}
                      className="bg-[#C5A46D] px-3 py-1.5 text-xs font-bold text-[#171615] cursor-pointer"
                    >
                      Mark Ready
                    </button>
                  )}
                  {o.status === "READY" && (
                    <button
                      type="button"
                      onClick={() => updateOrderStatus(o.id, "SERVED")}
                      className="bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                    >
                      Mark Served
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB: QR CODES */}
        {tab === "qr" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border border-[#C5A46D]/20 bg-[#211812] p-5">
              <div>
                <h2 className="font-serif text-2xl text-[#F5F0E8]">
                  25 Branded Table QR Cards
                </h2>
                <p className="text-xs text-[#D9CCBA]/75">
                  Each QR resolves cryptographically to its table &amp; live menu without exposing DB IDs.
                </p>
              </div>
              <button
                type="button"
                onClick={downloadAllQrPdf}
                className="inline-flex items-center gap-2 bg-[#C5A46D] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#171615] cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>Download All 25 QRs (Printable PDF)</span>
              </button>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
              {data.tables.map((t) => (
                <div
                  key={t.id}
                  className="border border-[#C5A46D]/25 bg-[#211812] p-4 text-center flex flex-col items-center"
                >
                  <p className="text-[9px] uppercase tracking-[0.22em] text-[#C5A46D]">
                    {String(data.restaurant.name)}
                  </p>
                  <h3 className="font-serif text-xl text-[#F5F0E8] mt-0.5">{t.label}</h3>
                  {qrImages[t.id] && (
                    <img
                      src={qrImages[t.id]}
                      alt={`${t.label} QR`}
                      className="my-3 h-36 w-36 bg-white p-1.5"
                    />
                  )}
                  <p className="text-[9px] uppercase tracking-[0.18em] text-[#D9CCBA]">
                    SCAN TO VIEW MENU &amp; ORDER
                  </p>
                  <div className="mt-3 flex gap-1.5 w-full">
                    <Link
                      href={`/menu/${data.restaurant.slug}/t/${t.qr_token}`}
                      className="flex-1 border border-[#C5A46D]/40 py-1.5 text-[10px] uppercase text-[#C5A46D] hover:bg-[#C5A46D] hover:text-[#171615]"
                    >
                      Open Menu
                    </Link>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch("/api/admin/tables", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ tableId: t.id, action: "REGENERATE_QR" }),
                        });
                        loadOverview();
                      }}
                      title="Regenerate QR Token"
                      className="border border-[#C5A46D]/30 px-2 py-1.5 text-[#D9CCBA] hover:text-[#C5A46D] cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: MENU */}
        {tab === "menu" && (
          <div className="grid gap-3 md:grid-cols-2">
            {data.menu.items.map((it) => {
              const avail = Boolean(it.is_available);
              return (
                <div
                  key={String(it.id)}
                  className="flex items-center justify-between border border-[#C5A46D]/20 bg-[#211812] p-4"
                >
                  <div>
                    <h4 className="font-serif text-lg text-[#F5F0E8]">{String(it.name)}</h4>
                    <p className="text-xs text-[#C5A46D]">
                      {sym}
                      {String(it.price)} · Station: {String(it.station)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch("/api/admin/menu", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ itemId: it.id, isAvailable: !avail }),
                      });
                      loadOverview();
                    }}
                    className={`px-3 py-1.5 text-xs font-semibold uppercase cursor-pointer ${
                      avail
                        ? "bg-emerald-700 text-white"
                        : "bg-red-800 text-red-100"
                    }`}
                  >
                    {avail ? "Available" : "Sold Out"}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB: RESERVATIONS */}
        {tab === "reservations" && (
          <div className="space-y-3">
            {data.reservations.map((r) => (
              <div
                key={String(r.id)}
                className="flex flex-wrap items-center justify-between gap-4 border border-[#C5A46D]/20 bg-[#211812] p-5"
              >
                <div>
                  <h4 className="font-serif text-xl text-[#F5F0E8]">
                    {String(r.guest_name)} ({String(r.guests_count)} Guests)
                  </h4>
                  <p className="text-xs text-[#D9CCBA]">
                    {String(r.reservation_date)} at {String(r.reservation_time)} ·{" "}
                    {String(r.phone)} · {String(r.email)}
                  </p>
                  {Boolean(r.special_requests) && (
                    <p className="mt-1 text-xs italic text-[#C5A46D]">
                      &ldquo;{String(r.special_requests)}&rdquo;
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="border border-[#C5A46D]/40 px-2.5 py-1 text-xs uppercase text-[#C5A46D]">
                    {String(r.status)}
                  </span>
                  {r.status === "ENQUIRY" && (
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/admin/reservations/${r.id}`, {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ status: "CONFIRMED" }),
                        });
                        loadOverview();
                      }}
                      className="bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                    >
                      Confirm
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Consolidated Billing & Table Session Modal */}
      {selectedTable && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setSelectedTable(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-[#C5A46D]/35 bg-[#171615] p-6"
          >
            <div className="flex items-start justify-between border-b border-[#C5A46D]/20 pb-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#C5A46D]">
                  Consolidated Session Billing
                </p>
                <h3 className="font-serif text-3xl text-[#F5F0E8]">
                  {selectedTable.label} · {selectedTable.zone}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTable(null)}
                className="text-[#D9CCBA] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {!selectedTable.active_session_id ? (
              <div className="py-10 text-center space-y-4">
                <p className="text-sm text-[#D9CCBA]">
                  This table is currently available with no active session.
                </p>
                <Link
                  href={`/menu/${data.restaurant.slug}/t/${selectedTable.qr_token}`}
                  className="inline-block bg-[#C5A46D] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#171615]"
                >
                  Open Table QR Ordering
                </Link>
              </div>
            ) : sessionDetails ? (
              <div className="mt-5 space-y-5">
                {/* Order Batches */}
                <div className="space-y-2">
                  {((sessionDetails.orders || []) as OrderRow[]).map((ord) => (
                    <div
                      key={ord.id}
                      className="border border-[#C5A46D]/20 bg-[#211812] p-3 text-xs"
                    >
                      <div className="flex justify-between font-semibold text-[#C5A46D]">
                        <span>
                          {ord.order_number} (Batch #{ord.batch_number})
                        </span>
                        <span>{ord.status}</span>
                      </div>
                      <div className="mt-1.5 space-y-1 text-[#D9CCBA]">
                        {ord.items.map((it) => (
                          <div key={it.id} className="flex justify-between">
                            <span>
                              {it.quantity}× {it.item_name}
                            </span>
                            <span>
                              {sym}
                              {it.line_total}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Invoice Totals */}
                {Boolean(sessionDetails.invoice) && (
                  <div className="border border-[#C5A46D]/25 bg-[#211812] p-4 text-sm space-y-1.5">
                    {(() => {
                      const inv = sessionDetails.invoice as Record<string, unknown>;
                      return (
                        <>
                          <div className="flex justify-between text-[#D9CCBA]">
                            <span>Subtotal</span>
                            <span>{sym}{String(inv.subtotal)}</span>
                          </div>
                          <div className="flex justify-between text-emerald-400">
                            <span>Discount</span>
                            <span>-{sym}{String(inv.discount_amount)}</span>
                          </div>
                          <div className="flex justify-between text-xs text-[#D9CCBA]/75">
                            <span>GST &amp; Service Charge</span>
                            <span>
                              {sym}
                              {Number(inv.tax_amount) + Number(inv.service_charge)}
                            </span>
                          </div>
                          <div className="flex justify-between border-t border-[#C5A46D]/20 pt-2 font-serif text-xl text-[#F5F0E8]">
                            <span>Total / Paid</span>
                            <span className="text-[#C5A46D]">
                              {sym}{String(inv.total_amount)} / {sym}{String(inv.paid_amount)}
                            </span>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                )}

                {/* Record Payment & Discount */}
                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    type="number"
                    placeholder="Discount (₹)"
                    value={discountInput}
                    onChange={(e) => setDiscountInput(e.target.value)}
                    className="border border-[#C5A46D]/25 bg-[#211812] px-3 py-2 text-sm text-[#F5F0E8]"
                  />
                  <input
                    type="number"
                    placeholder="Payment Amount (₹)"
                    value={payAmountInput}
                    onChange={(e) => setPayAmountInput(e.target.value)}
                    className="border border-[#C5A46D]/25 bg-[#211812] px-3 py-2 text-sm text-[#F5F0E8]"
                  />
                  <select
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value as never)}
                    className="border border-[#C5A46D]/25 bg-[#211812] px-3 py-2 text-sm text-[#F5F0E8]"
                  >
                    <option value="UPI">UPI</option>
                    <option value="CASH">Cash</option>
                    <option value="CARD">Card</option>
                    <option value="ONLINE">Online</option>
                  </select>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => handlePaymentOrDiscount(false)}
                    className="bg-[#C5A46D] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#171615] cursor-pointer"
                  >
                    Record Payment
                  </button>
                  <button
                    type="button"
                    onClick={downloadPdfInvoice}
                    className="inline-flex items-center gap-1.5 border border-[#C5A46D]/40 px-4 py-2.5 text-xs uppercase text-[#C5A46D] cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>PDF Invoice</span>
                  </button>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `Thank you for dining at The Royal Family Restaurant! ${selectedTable.label} Invoice Total: ${sym}${
                        (sessionDetails.invoice as Record<string, unknown>)?.total_amount ?? 0
                      }`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 border border-[#C5A46D]/40 px-4 py-2.5 text-xs uppercase text-[#D9CCBA]"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>WhatsApp Bill</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleCloseSession}
                    className="ml-auto bg-red-800 px-4 py-2.5 text-xs font-semibold uppercase text-white cursor-pointer"
                  >
                    Close &amp; Release Table
                  </button>
                </div>
              </div>
            ) : (
              <p className="py-6 text-sm text-[#D9CCBA]">Loading session details...</p>
            )}
          </div>
        </div>
      )}

      {/* Reset Demo Confirmation Modal */}
      {resetConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md border border-[#C5A46D]/30 bg-[#171615] p-6">
            <h3 className="font-serif text-2xl text-[#F5F0E8]">Reset Demo Data?</h3>
            <p className="mt-2 text-sm text-[#D9CCBA]">
              This restores all 25 tables, original QR mappings, 9 menu categories, 38
              dishes, and sample orders/reservations.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setResetConfirmOpen(false)}
                className="border border-[#C5A46D]/30 px-4 py-2 text-xs uppercase text-[#D9CCBA] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDemoReset}
                className="bg-[#C5A46D] px-4 py-2 text-xs font-bold uppercase text-[#171615] cursor-pointer"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
