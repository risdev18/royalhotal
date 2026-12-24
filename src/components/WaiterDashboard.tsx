"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BellRing, Check, PlusCircle, Utensils } from "lucide-react";
import { DemoBar } from "./DemoBar";
import { StaffLoginCard } from "./StaffLoginCard";

export function WaiterDashboard() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [data, setData] = useState<{
    restaurant: { id: string; slug: string; currency_symbol: string };
    tables: {
      id: string;
      table_number: number;
      label: string;
      zone: string;
      qr_token: string;
      active_session_id: string | null;
      session_status: string | null;
      invoice_total: number | null;
    }[];
    orders: {
      id: string;
      order_number: string;
      table_label: string;
      status: string;
      items: { id: string; item_name: string; quantity: number }[];
    }[];
    waiterRequests: {
      id: string;
      table_label: string;
      request_type: string;
      message: string | null;
      status: string;
    }[];
  } | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/overview");
    if (res.status === 401) {
      setAuthed(false);
      return;
    }
    if (res.ok) {
      setData(await res.json());
      setAuthed(true);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!data?.restaurant?.id) return;
    const es = new EventSource(`/api/events?restaurantId=${data.restaurant.id}`);
    es.onmessage = (ev) => {
      try {
        const parsed = JSON.parse(ev.data);
        if (parsed.type && parsed.type !== "CONNECTED") load();
      } catch {
        // ignore
      }
    };
    return () => es.close();
  }, [data?.restaurant?.id, load]);

  if (authed === false) {
    return (
      <div className="min-h-screen bg-[#171615]">
        <DemoBar currentRoute="waiter" />
        <div className="px-4 py-8">
          <StaffLoginCard title="Waiter & Captain Login" onSuccess={load} />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#171615] text-[#D9CCBA]">
        <DemoBar currentRoute="waiter" />
        <div className="p-12 text-center text-sm">Loading Waiter Console...</div>
      </div>
    );
  }

  const readyOrders = data.orders.filter((o) => o.status === "READY");
  const pendingRequests = data.waiterRequests.filter((r) => r.status !== "RESOLVED");

  return (
    <div className="min-h-screen bg-[#171615] text-[#F5F0E8]">
      <DemoBar tables={data.tables} currentRoute="waiter" />

      <header className="border-b border-[#C5A46D]/20 bg-[#211812] px-6 py-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-3">
            <BellRing className="h-6 w-6 text-[#C5A46D]" />
            <div>
              <h1 className="font-serif text-2xl md:text-3xl">
                Waiter &amp; Captain Dashboard
              </h1>
              <p className="text-xs text-[#D9CCBA]/70">
                Table service alerts, ready dishes &amp; captain ordering
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl p-6 space-y-8">
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Customer Service Requests */}
          <section className="border border-[#C5A46D]/25 bg-[#211812] p-6">
            <h2 className="font-serif text-2xl text-[#F5F0E8] mb-4">
              Active Table Requests ({pendingRequests.length})
            </h2>
            {pendingRequests.length === 0 ? (
              <p className="text-sm text-[#D9CCBA]/70">No pending guest requests.</p>
            ) : (
              <div className="space-y-3">
                {pendingRequests.map((req) => (
                  <div
                    key={req.id}
                    className="flex items-center justify-between gap-4 border border-[#C5A46D]/25 bg-[#171615] p-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="bg-[#C5A46D] px-2 py-0.5 text-[10px] font-bold uppercase text-[#171615]">
                          {req.table_label}
                        </span>
                        <span className="text-sm font-semibold text-[#F5F0E8]">
                          {req.request_type.replace("_", " ")}
                        </span>
                      </div>
                      {req.message && (
                        <p className="mt-1 text-xs text-[#D9CCBA]/80">{req.message}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/admin/waiter-requests/${req.id}`, {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ status: "RESOLVED" }),
                        });
                        load();
                      }}
                      className="inline-flex items-center gap-1 bg-emerald-600 px-3 py-2 text-xs font-semibold text-white cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Resolve
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Ready to Serve */}
          <section className="border border-[#C5A46D]/25 bg-[#211812] p-6">
            <h2 className="font-serif text-2xl text-[#F5F0E8] mb-4">
              Ready for Pickup ({readyOrders.length})
            </h2>
            {readyOrders.length === 0 ? (
              <p className="text-sm text-[#D9CCBA]/70">No orders waiting at pass.</p>
            ) : (
              <div className="space-y-3">
                {readyOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="flex items-center justify-between gap-4 border border-emerald-500/40 bg-emerald-950/20 p-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="bg-emerald-500 px-2 py-0.5 text-[10px] font-bold uppercase text-black">
                          {ord.table_label}
                        </span>
                        <span className="font-serif text-lg">{ord.order_number}</span>
                      </div>
                      <p className="mt-1 text-xs text-[#D9CCBA]">
                        {ord.items.map((i) => `${i.quantity}× ${i.item_name}`).join(", ")}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/admin/orders/${ord.id}`, {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ status: "SERVED" }),
                        });
                        load();
                      }}
                      className="inline-flex items-center gap-1 bg-[#C5A46D] px-3 py-2 text-xs font-bold uppercase text-[#171615] cursor-pointer"
                    >
                      <Utensils className="h-3.5 w-3.5" />
                      Served
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Captain Assisted Table Ordering */}
        <section>
          <h2 className="font-serif text-2xl text-[#F5F0E8] mb-4">
            Assist Guests / Place Order for Any Table
          </h2>
          <div className="grid gap-3 sm:grid-cols-3 md:grid-cols-5">
            {data.tables.map((t) => (
              <Link
                key={t.id}
                href={`/menu/${data.restaurant.slug}/t/${t.qr_token}`}
                className="flex items-center justify-between border border-[#C5A46D]/20 bg-[#211812] p-3.5 hover:border-[#C5A46D] transition"
              >
                <div>
                  <div className="font-serif text-lg text-[#F5F0E8]">{t.label}</div>
                  <div className="text-[10px] uppercase text-[#D9CCBA]/60">
                    {t.active_session_id ? t.session_status : "Available"}
                  </div>
                </div>
                <PlusCircle className="h-4 w-4 text-[#C5A46D]" />
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
