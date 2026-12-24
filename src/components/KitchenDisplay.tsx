"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ChefHat, Clock, CheckCircle2, Flame } from "lucide-react";
import { DemoBar } from "./DemoBar";
import { StaffLoginCard } from "./StaffLoginCard";

interface KdsItem {
  id: string;
  item_name: string;
  station: string;
  variant_name?: string;
  quantity: number;
  removed_ingredients?: string[];
  special_instructions?: string;
  addons?: { addon_name: string }[];
}

interface KdsOrder {
  id: string;
  order_number: string;
  batch_number: number;
  table_label: string;
  status: string;
  created_at: string;
  special_instructions?: string;
  items: KdsItem[];
}

export function KitchenDisplay() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [restaurantId, setRestaurantId] = useState<string>("");
  const [tables, setTables] = useState([]);
  const [orders, setOrders] = useState<KdsOrder[]>([]);
  const [station, setStation] = useState<"all" | "kitchen" | "bar" | "dessert">("all");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/overview");
    if (res.status === 401) {
      setAuthed(false);
      return;
    }
    if (res.ok) {
      const json = await res.json();
      setRestaurantId(json.restaurant.id);
      setTables(json.tables);
      setOrders(json.orders);
      setAuthed(true);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!restaurantId) return;
    const es = new EventSource(`/api/events?restaurantId=${restaurantId}`);
    es.onmessage = (ev) => {
      try {
        const parsed = JSON.parse(ev.data);
        if (parsed.type && parsed.type !== "CONNECTED") load();
      } catch {
        // ignore
      }
    };
    return () => es.close();
  }, [restaurantId, load]);

  async function advanceOrder(orderId: string, status: string) {
    await fetch(`/api/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    load();
  }

  if (authed === false) {
    return (
      <div className="min-h-screen bg-[#171615]">
        <DemoBar currentRoute="kitchen" />
        <div className="px-4 py-8">
          <StaffLoginCard title="Kitchen Display Sign In" onSuccess={load} />
        </div>
      </div>
    );
  }

  const activeOrders = orders
    .filter((o) => ["NEW", "ACCEPTED", "PREPARING", "READY"].includes(o.status))
    .map((o) => ({
      ...o,
      filteredItems:
        station === "all" ? o.items : o.items.filter((i) => i.station === station),
    }))
    .filter((o) => o.filteredItems.length > 0);

  return (
    <div className="min-h-screen bg-[#120E0B] text-[#F5F0E8]">
      <DemoBar tables={tables} currentRoute="kitchen" />

      <header className="border-b border-[#C5A46D]/25 bg-[#171615] px-6 py-4">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ChefHat className="h-7 w-7 text-[#C5A46D]" />
            <div>
              <h1 className="font-serif text-2xl md:text-3xl text-[#F5F0E8]">
                Kitchen Display System (KDS)
              </h1>
              <p className="text-xs text-[#D9CCBA]/70">
                Live station routing · Zero-refresh order tickets
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            {(["all", "kitchen", "bar", "dessert"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStation(st)}
                className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider border cursor-pointer ${
                  station === st
                    ? "border-[#C5A46D] bg-[#C5A46D] text-[#171615]"
                    : "border-[#C5A46D]/25 text-[#D9CCBA]"
                }`}
              >
                {st === "all" ? "All Stations" : st}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl p-6">
        {activeOrders.length === 0 ? (
          <div className="border border-[#C5A46D]/20 bg-[#171615] p-16 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400 mb-3" />
            <p className="font-serif text-2xl">All Caught Up!</p>
            <p className="mt-1 text-sm text-[#D9CCBA]/70">
              No active tickets pending for the selected station.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {activeOrders.map((ord) => {
              const borderStyle =
                ord.status === "NEW"
                  ? "border-amber-400"
                  : ord.status === "PREPARING"
                  ? "border-sky-400"
                  : ord.status === "READY"
                  ? "border-emerald-400"
                  : "border-[#C5A46D]";

              return (
                <div
                  key={ord.id}
                  className={`flex flex-col justify-between border-2 ${borderStyle} bg-[#171615] p-5`}
                >
                  <div>
                    <div className="flex items-center justify-between border-b border-white/10 pb-3">
                      <div>
                        <span className="bg-[#C5A46D] px-2.5 py-1 text-xs font-bold uppercase text-[#171615]">
                          {ord.table_label}
                        </span>
                        <span className="ml-2 font-serif text-xl">
                          {ord.order_number}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs text-[#D9CCBA]">
                        <Clock className="h-3.5 w-3.5 text-[#C5A46D]" />
                        Batch #{ord.batch_number}
                      </span>
                    </div>

                    <div className="mt-4 space-y-3">
                      {ord.filteredItems.map((it) => (
                        <div key={it.id} className="border-b border-white/5 pb-2.5">
                          <div className="flex items-start justify-between text-base font-semibold">
                            <span>
                              <span className="text-[#C5A46D] mr-2">{it.quantity}×</span>
                              {it.item_name}
                            </span>
                            <span className="text-[10px] uppercase border border-white/20 px-1.5 py-0.5 text-[#D9CCBA]">
                              {it.station}
                            </span>
                          </div>
                          {it.variant_name && (
                            <p className="text-xs text-[#C5A46D] ml-6">{it.variant_name}</p>
                          )}
                          {it.addons && it.addons.length > 0 && (
                            <p className="text-xs text-sky-300 ml-6">
                              + {it.addons.map((a) => a.addon_name).join(", ")}
                            </p>
                          )}
                          {it.removed_ingredients && it.removed_ingredients.length > 0 && (
                            <p className="text-xs text-amber-300 ml-6">
                              Note: {it.removed_ingredients.join(", ")}
                            </p>
                          )}
                          {it.special_instructions && (
                            <p className="text-xs italic text-red-300 ml-6">
                              &ldquo;{it.special_instructions}&rdquo;
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-white/10 flex gap-2">
                    {ord.status === "NEW" && (
                      <button
                        type="button"
                        onClick={() => advanceOrder(ord.id, "ACCEPTED")}
                        className="flex-1 bg-amber-500 py-3 text-xs font-bold uppercase text-black cursor-pointer"
                      >
                        Accept Ticket
                      </button>
                    )}
                    {(ord.status === "NEW" || ord.status === "ACCEPTED") && (
                      <button
                        type="button"
                        onClick={() => advanceOrder(ord.id, "PREPARING")}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 bg-sky-600 py-3 text-xs font-bold uppercase text-white cursor-pointer"
                      >
                        <Flame className="h-4 w-4" />
                        Start Cooking
                      </button>
                    )}
                    {ord.status === "PREPARING" && (
                      <button
                        type="button"
                        onClick={() => advanceOrder(ord.id, "READY")}
                        className="flex-1 bg-emerald-600 py-3 text-xs font-bold uppercase text-white cursor-pointer"
                      >
                        Mark Ready
                      </button>
                    )}
                    {ord.status === "READY" && (
                      <button
                        type="button"
                        onClick={() => advanceOrder(ord.id, "SERVED")}
                        className="flex-1 bg-[#C5A46D] py-3 text-xs font-bold uppercase text-[#171615] cursor-pointer"
                      >
                        Bump / Served
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
