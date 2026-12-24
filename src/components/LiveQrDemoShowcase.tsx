"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  QrCode,
  Radio,
  ExternalLink,
  Sparkles,
  Clock,
  CheckCircle2,
  ChefHat,
  LayoutDashboard,
  Receipt,
  Store,
  Home,
} from "lucide-react";
import { DemoTableSummary } from "./DemoBar";
import { RoyalBillModal } from "./RoyalBillModal";

interface DemoOrderFeedItem {
  id: string;
  session_id: string;
  order_number: string;
  batch_number: number;
  status: string;
  total_amount: number;
  created_at: string;
  table_number: number;
  table_label: string;
  table_zone: string;
  items: {
    item_name: string;
    quantity: number;
    variant_name?: string;
    line_total: number;
  }[];
}

interface ConsolidatedTableSession {
  session_id: string;
  session_status: string;
  table_id: string;
  table_number: number;
  table_label: string;
  table_zone: string;
  invoice_number: string;
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  service_charge: number;
  total_amount: number;
  paid_amount: number;
  invoice_status: string;
  orders: DemoOrderFeedItem[];
}

export function LiveQrDemoShowcase({
  restaurantId,
  slug,
  currencySymbol = "₹",
  tables,
}: {
  restaurantId: string;
  slug: string;
  currencySymbol?: string;
  tables: DemoTableSummary[];
}) {
  const [qrMap, setQrMap] = useState<Record<string, string>>({});
  const [orders, setOrders] = useState<DemoOrderFeedItem[]>([]);
  const [consolidatedTables, setConsolidatedTables] = useState<
    ConsolidatedTableSession[]
  >([]);
  const [orderFilter, setOrderFilter] = useState<"PENDING" | "DONE">("PENDING");
  const [flashId, setFlashId] = useState<string | null>(null);
  const [simulating, setSimulating] = useState(false);
  const [activeBillSession, setActiveBillSession] =
    useState<ConsolidatedTableSession | null>(null);

  const loadFeed = useCallback(async () => {
    try {
      const res = await fetch("/api/public/demo-feed");
      if (res.ok) {
        const json = await res.json();
        setOrders(json.orders || []);
        setConsolidatedTables(json.consolidatedTables || []);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  useEffect(() => {
    const es = new EventSource(`/api/events?restaurantId=${restaurantId}`);
    es.onmessage = (ev) => {
      try {
        const parsed = JSON.parse(ev.data);
        if (parsed.type === "ORDER_CREATED" && parsed.payload?.orderId) {
          setFlashId(String(parsed.payload.orderId));
          setTimeout(() => setFlashId(null), 5000);
        }
        if (parsed.type && parsed.type !== "CONNECTED") {
          loadFeed();
        }
      } catch {
        // ignore
      }
    };
    return () => es.close();
  }, [restaurantId, loadFeed]);

  useEffect(() => {
    if (typeof window === "undefined" || tables.length === 0) return;
    const origin = window.location.origin;
    Promise.all(
      tables.map(async (t) => {
        const url = `${origin}/menu/${slug}/t/${t.qr_token}`;
        const dataUrl = await QRCode.toDataURL(url, { width: 160, margin: 1 });
        return [t.id, dataUrl] as const;
      })
    ).then((entries) => setQrMap(Object.fromEntries(entries)));
  }, [tables, slug]);

  async function simulateTable1Order() {
    if (!tables[0] || simulating) return;
    setSimulating(true);
    try {
      const t1Res = await fetch(`/api/public/table/${slug}/${tables[0].qr_token}`);
      if (!t1Res.ok) return;
      const t1Data = await t1Res.json();

      await fetch("/api/public/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurantId,
          tableId: t1Data.table.id,
          sessionId: t1Data.session.id,
          idempotencyKey: `demo_sim_${Date.now()}`,
          items: [
            { menuItemId: "item_butter_chicken", quantity: 1 },
            { menuItemId: "item_garlic_naan", quantity: 2 },
          ],
        }),
      });
      await loadFeed();
    } finally {
      setSimulating(false);
    }
  }

  async function markOrderStatus(orderId: string, status: "PREPARING" | "READY" | "SERVED") {
    await fetch("/api/public/demo-deliver", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ restaurantId, orderId, status }),
    });
    await loadFeed();
  }

  const pendingOrders = orders.filter((o) =>
    ["NEW", "ACCEPTED", "PREPARING", "READY"].includes(o.status)
  );
  const doneOrders = orders.filter((o) => o.status === "SERVED");
  const displayedOrders = orderFilter === "PENDING" ? pendingOrders : doneOrders;

  return (
    <section className="min-h-screen bg-[#120E0B] py-12 pb-28">
      <div className="mx-auto max-w-7xl px-6 space-y-10">
        {/* Clear Shop Owner Perspective Banner */}
        <div className="border border-[#C5A46D]/40 bg-[#211812] p-6">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-[#C5A46D] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-[#171615]">
                <Store className="h-3.5 w-3.5" />
                <span>YOU ARE VIEWING: SHOP OWNER LIVE DASHBOARD</span>
              </div>
              <h1 className="mt-3 font-serif text-3xl text-[#F5F0E8] md:text-5xl">
                How Restaurant Owners Manage Orders &amp; Consolidated Bills
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-[#D9CCBA]/85">
                See pending vs. delivered orders, watch follow-up orders from the same
                table merge into <strong className="text-[#C5A46D]">one single combined bill</strong>,
                and print the Royal Heritage Bill.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/"
                className="inline-flex items-center gap-2 border border-[#C5A46D]/40 px-4 py-2.5 text-xs uppercase tracking-wider text-[#F5F0E8] hover:border-[#C5A46D]"
              >
                <Home className="h-3.5 w-3.5 text-[#C5A46D]" />
                <span>Customer Website</span>
              </Link>
              <button
                type="button"
                onClick={simulateTable1Order}
                disabled={simulating}
                className="inline-flex items-center gap-2 bg-[#C5A46D] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#171615] hover:bg-[#D9CCBA] cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{simulating ? "Sending..." : "Simulate Table 01 Follow-Up Order"}</span>
              </button>
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 border border-[#C5A46D]/40 px-4 py-2.5 text-xs uppercase tracking-wider text-[#C5A46D]"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span>Full Admin</span>
              </Link>
              <Link
                href="/kitchen"
                className="inline-flex items-center gap-2 border border-[#C5A46D]/40 px-4 py-2.5 text-xs uppercase tracking-wider text-[#D9CCBA]"
              >
                <ChefHat className="h-3.5 w-3.5" />
                <span>Kitchen KDS</span>
              </Link>
            </div>
          </div>

          {/* 3-Step Flow Indicator */}
          <div className="mt-6 grid gap-3 border-t border-[#C5A46D]/20 pt-5 text-xs sm:grid-cols-3">
            <div className="border border-[#C5A46D]/20 bg-[#171615] p-3">
              <span className="font-bold text-[#C5A46D]">STEP 1 · CUSTOMER ORDERS</span>
              <p className="mt-1 text-[#D9CCBA]/80">
                Guest scans any of the 25 Table QRs, enters Name &amp; Phone, and orders dishes.
              </p>
            </div>
            <div className="border border-[#C5A46D]/20 bg-[#171615] p-3">
              <span className="font-bold text-[#C5A46D]">STEP 2 · OWNER MARKS DELIVERED</span>
              <p className="mt-1 text-[#D9CCBA]/80">
                Shop owner sees Pending orders, clicks &ldquo;Mark Delivered / Done&rdquo;, and tracks follow-up batches.
              </p>
            </div>
            <div className="border border-[#C5A46D]/20 bg-[#171615] p-3">
              <span className="font-bold text-[#C5A46D]">STEP 3 · ONE COMBINED ROYAL BILL</span>
              <p className="mt-1 text-[#D9CCBA]/80">
                All batches from the same table merge into 1 printable Royal Bill with UPI QR &amp; Loyalty Points.
              </p>
            </div>
          </div>
        </div>

        {/* MAIN GRID: PENDING/DONE ORDERS + CONSOLIDATED TABLE BILLS */}
        <div className="grid gap-8 lg:grid-cols-12">
          {/* LEFT: PENDING vs DONE ORDER QUEUE */}
          <div className="lg:col-span-6 border border-[#C5A46D]/30 bg-[#171615] p-6 flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C5A46D]/20 pb-4 mb-4">
              <div>
                <div className="flex items-center gap-2">
                  <Radio className="h-4 w-4 text-emerald-400 animate-pulse" />
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-400">
                    LIVE ORDER QUEUE
                  </span>
                </div>
                <h2 className="font-serif text-2xl text-[#F5F0E8] mt-0.5">
                  Pending &amp; Delivered Orders
                </h2>
              </div>

              <div className="flex border border-[#C5A46D]/30">
                <button
                  type="button"
                  onClick={() => setOrderFilter("PENDING")}
                  className={`px-3 py-1.5 text-xs font-bold uppercase cursor-pointer ${
                    orderFilter === "PENDING"
                      ? "bg-[#C5A46D] text-[#171615]"
                      : "text-[#D9CCBA]"
                  }`}
                >
                  Pending ({pendingOrders.length})
                </button>
                <button
                  type="button"
                  onClick={() => setOrderFilter("DONE")}
                  className={`px-3 py-1.5 text-xs font-bold uppercase cursor-pointer ${
                    orderFilter === "DONE"
                      ? "bg-emerald-600 text-white"
                      : "text-[#D9CCBA]"
                  }`}
                >
                  Delivered / Done ({doneOrders.length})
                </button>
              </div>
            </div>

            <div className="flex-1 max-h-[520px] overflow-y-auto space-y-3 pr-1">
              {displayedOrders.length === 0 ? (
                <p className="py-12 text-center text-sm text-[#D9CCBA]/70">
                  No orders in this tab right now.
                </p>
              ) : (
                displayedOrders.map((ord) => {
                  const isNewFlash = flashId === ord.id;
                  return (
                    <div
                      key={ord.id}
                      className={`border p-4 transition ${
                        isNewFlash
                          ? "border-emerald-400 bg-emerald-950/40"
                          : "border-[#C5A46D]/20 bg-[#211812]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="bg-[#C5A46D] px-2 py-0.5 text-[10px] font-bold uppercase text-[#171615]">
                            {ord.table_label}
                          </span>
                          <span className="font-serif text-lg text-[#F5F0E8]">
                            {ord.order_number}
                          </span>
                          <span className="border border-[#C5A46D]/30 px-2 py-0.5 text-[10px] text-[#C5A46D]">
                            {ord.batch_number > 1
                              ? `Follow-Up Batch #${ord.batch_number}`
                              : "Batch #1"}
                          </span>
                        </div>
                        <span className="border border-white/20 px-2 py-0.5 text-[10px] font-bold uppercase text-[#F5F0E8]">
                          {ord.status}
                        </span>
                      </div>

                      <div className="mt-2.5 space-y-1 text-xs text-[#D9CCBA]">
                        {ord.items.map((it, idx) => (
                          <div key={idx} className="flex justify-between">
                            <span>
                              {it.quantity}× {it.item_name}
                              {it.variant_name ? ` (${it.variant_name})` : ""}
                            </span>
                            <span>
                              {currencySymbol}
                              {it.line_total}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#C5A46D]/15 pt-2.5 text-[11px]">
                        <span className="inline-flex items-center gap-1 text-[#D9CCBA]/70">
                          <Clock className="h-3 w-3 text-[#C5A46D]" />
                          {ord.created_at} · {currencySymbol}
                          {ord.total_amount}
                        </span>

                        {ord.status !== "SERVED" ? (
                          <button
                            type="button"
                            onClick={() => markOrderStatus(ord.id, "SERVED")}
                            className="inline-flex items-center gap-1 bg-emerald-600 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white hover:bg-emerald-500 cursor-pointer"
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            Mark Delivered / Done
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Delivered to Table
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* RIGHT: CONSOLIDATED TABLE BILLS (ALL FOLLOW-UP ORDERS MERGED INTO 1 BILL) */}
          <div className="lg:col-span-6 border border-[#C5A46D]/30 bg-[#171615] p-6 flex flex-col">
            <div className="border-b border-[#C5A46D]/20 pb-4 mb-4">
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#C5A46D]">
                <Receipt className="h-4 w-4" />
                <span>CONSOLIDATED TABLE BILLING</span>
              </div>
              <h2 className="font-serif text-2xl text-[#F5F0E8] mt-0.5">
                All Orders Per Table Merged Into 1 Printable Bill
              </h2>
            </div>

            <div className="flex-1 max-h-[520px] overflow-y-auto space-y-4 pr-1">
              {consolidatedTables.map((tbl) => (
                <div
                  key={tbl.session_id}
                  className="border border-[#C5A46D]/30 bg-[#211812] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between border-b border-[#C5A46D]/15 pb-2">
                    <div>
                      <span className="font-serif text-xl text-[#F5F0E8]">
                        {tbl.table_label}
                      </span>
                      <span className="ml-2 text-xs text-[#C5A46D]">
                        {tbl.orders.length} Order Batch(es) Merged · {tbl.invoice_number}
                      </span>
                    </div>
                    <span className="bg-[#C5A46D]/20 px-2 py-0.5 text-[10px] font-bold uppercase text-[#C5A46D]">
                      {tbl.invoice_status}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-[#D9CCBA]">
                    {tbl.orders.map((b) => (
                      <div
                        key={b.id}
                        className="flex items-center justify-between border-l-2 border-[#C5A46D]/50 pl-2.5"
                      >
                        <span>
                          {b.order_number} (Batch #{b.batch_number} · {b.status}) —{" "}
                          {b.items.map((i) => `${i.quantity}× ${i.item_name}`).join(", ")}
                        </span>
                        <span className="font-semibold text-[#F5F0E8] ml-2">
                          {currencySymbol}
                          {b.total_amount}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#C5A46D]/20 pt-3">
                    <div className="font-serif text-xl text-[#C5A46D]">
                      Combined Bill: {currencySymbol}
                      {tbl.total_amount}
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveBillSession(tbl)}
                      className="inline-flex items-center gap-1.5 bg-[#C5A46D] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#171615] hover:bg-[#D9CCBA] cursor-pointer"
                    >
                      <Receipt className="h-3.5 w-3.5" />
                      View &amp; Print Combined Royal Bill
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ALL 25 TABLE QR CODES */}
        <div className="border border-[#C5A46D]/25 bg-[#171615] p-6">
          <div className="flex items-center justify-between border-b border-[#C5A46D]/20 pb-4 mb-5">
            <div className="flex items-center gap-2">
              <QrCode className="h-5 w-5 text-[#C5A46D]" />
              <h3 className="font-serif text-2xl text-[#F5F0E8]">
                All 25 Table QR Codes (Scan with Mobile Camera or Click)
              </h3>
            </div>
            <span className="text-[11px] uppercase tracking-wider text-[#C5A46D]">
              25 Active Tables
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {tables.map((t) => (
              <Link
                key={t.id}
                href={`/menu/${slug}/t/${t.qr_token}`}
                className="group flex flex-col items-center border border-[#C5A46D]/20 bg-[#211812] p-3 text-center transition hover:border-[#C5A46D]"
              >
                <span className="font-serif text-base text-[#F5F0E8] group-hover:text-[#C5A46D]">
                  {t.label}
                </span>
                <span className="text-[9px] uppercase tracking-wider text-[#D9CCBA]/60 mb-2">
                  {t.zone}
                </span>
                {qrMap[t.id] ? (
                  <img
                    src={qrMap[t.id]}
                    alt={`${t.label} QR code`}
                    className="h-24 w-24 bg-white p-1"
                  />
                ) : (
                  <div className="h-24 w-24 bg-[#171615] animate-pulse" />
                )}
                <span className="mt-2 inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-[#C5A46D]">
                  <span>Open Menu</span>
                  <ExternalLink className="h-2.5 w-2.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Combined Royal Bill Modal */}
      {activeBillSession && (
        <RoyalBillModal
          restaurantId={restaurantId}
          restaurantName="The Royal Family Restaurant"
          currencySymbol={currencySymbol}
          tableLabel={activeBillSession.table_label}
          sessionId={activeBillSession.session_id}
          orders={activeBillSession.orders}
          invoice={{
            invoice_number: activeBillSession.invoice_number,
            subtotal: activeBillSession.subtotal,
            discount_amount: activeBillSession.discount_amount,
            tax_amount: activeBillSession.tax_amount,
            service_charge: activeBillSession.service_charge,
            total_amount: activeBillSession.total_amount,
            paid_amount: activeBillSession.paid_amount,
            status: activeBillSession.invoice_status,
          }}
          onClose={() => setActiveBillSession(null)}
          onSettled={loadFeed}
        />
      )}
    </section>
  );
}
