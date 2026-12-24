"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Crown,
  Search,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  Bell,
  Receipt,
  CheckCircle2,
  X,
  UtensilsCrossed,
  Clock,
  Globe,
  Sparkles,
} from "lucide-react";
import { DemoBar, DemoTableSummary } from "./DemoBar";
import { RoyalBillModal } from "./RoyalBillModal";
import { LocaleCode, UI_TRANSLATIONS } from "@/lib/i18n";

interface Variant {
  id: string;
  name: string;
  price_delta: number;
  is_default: number;
}

interface Addon {
  id: string;
  name: string;
  price: number;
}

interface MenuItem {
  id: string;
  category_id: string;
  name: string;
  name_hi?: string;
  name_mr?: string;
  description: string;
  price: number;
  image_url: string;
  dietary_type: "veg" | "non_veg" | "vegan";
  allergens: string[];
  is_bestseller: boolean;
  is_available: boolean;
  variants: Variant[];
  addons: Addon[];
}

interface Category {
  id: string;
  name: string;
  name_hi?: string;
  name_mr?: string;
}

interface CartLine {
  uid: string;
  menuItem: MenuItem;
  variant?: Variant;
  addons: Addon[];
  removedIngredients: string[];
  specialInstructions: string;
  quantity: number;
}

interface SessionOrder {
  id: string;
  order_number: string;
  batch_number: number;
  status: string;
  subtotal: number;
  tax_amount: number;
  service_charge: number;
  total_amount: number;
  created_at: string;
  items: {
    id: string;
    item_name: string;
    variant_name?: string;
    quantity: number;
    line_total: number;
    status: string;
    addons?: { addon_name: string; price: number }[];
  }[];
}

interface Invoice {
  invoice_number: string;
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  service_charge: number;
  total_amount: number;
  paid_amount: number;
  status: string;
}

const REMOVAL_OPTIONS = ["No Onion", "No Garlic", "Less Spicy", "No Coriander", "Jain Style"];

export function QrTableExperience({
  initialData,
  tables,
  slug,
  token,
}: {
  initialData: {
    restaurant: {
      id: string;
      slug: string;
      name: string;
      currency_symbol: string;
      tax_name: string;
      tax_rate: number;
      service_charge_rate: number;
    };
    table: { id: string; table_number: number; label: string; zone: string };
    session: { id: string; status: string };
    orders: SessionOrder[];
    invoice: Invoice | null;
    menu: { categories: Category[]; items: MenuItem[] };
  };
  tables: DemoTableSummary[];
  slug: string;
  token: string;
}) {
  const [data, setData] = useState(initialData);
  const [locale, setLocale] = useState<LocaleCode>("en");
  const t = UI_TRANSLATIONS[locale];

  const [search, setSearch] = useState("");
  const [selectedCat, setSelectedCat] = useState<string>("all");
  const [dietFilter, setDietFilter] = useState<"all" | "veg" | "non_veg" | "vegan">("all");

  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [billOpen, setBillOpen] = useState(false);
  const [royalBillOpen, setRoyalBillOpen] = useState(false);
  const [serviceOpen, setServiceOpen] = useState(false);
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);

  // Customisation modal state
  const [selVariant, setSelVariant] = useState<Variant | undefined>(undefined);
  const [selAddons, setSelAddons] = useState<Addon[]>([]);
  const [selRemovals, setSelRemovals] = useState<string[]>([]);
  const [selNotes, setSelNotes] = useState("");
  const [selQty, setSelQty] = useState(1);

  const [submitting, setSubmitting] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [orderBanner, setOrderBanner] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `ord_${Date.now()}_${Math.random().toString(36).slice(2)}`
  );

  // Refresh session state via SSE
  useEffect(() => {
    const refresh = async () => {
      try {
        const res = await fetch(`/api/public/table/${slug}/${token}`);
        if (res.ok) {
          const next = await res.json();
          setData(next);
        }
      } catch {
        // ignore transient errors
      }
    };

    const es = new EventSource(`/api/events?restaurantId=${data.restaurant.id}`);
    es.onmessage = (ev) => {
      try {
        const parsed = JSON.parse(ev.data);
        if (parsed.type && parsed.type !== "CONNECTED") {
          refresh();
        }
      } catch {
        // ignore
      }
    };
    return () => es.close();
  }, [slug, token, data.restaurant.id]);

  const filteredItems = useMemo(() => {
    return data.menu.items.filter((it) => {
      if (selectedCat !== "all" && it.category_id !== selectedCat) return false;
      if (dietFilter !== "all" && it.dietary_type !== dietFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          it.name.toLowerCase().includes(q) ||
          it.description.toLowerCase().includes(q) ||
          (it.name_hi && it.name_hi.includes(search)) ||
          (it.name_mr && it.name_mr.includes(search))
        );
      }
      return true;
    });
  }, [data.menu.items, selectedCat, dietFilter, search]);

  function openCustomize(item: MenuItem) {
    if (!item.is_available) return;
    setCustomizingItem(item);
    const defVar = item.variants.find((v) => v.is_default) || item.variants[0];
    setSelVariant(defVar);
    setSelAddons([]);
    setSelRemovals([]);
    setSelNotes("");
    setSelQty(1);
  }

  function quickAdd(item: MenuItem) {
    if (!item.is_available) return;
    if (item.variants.length > 0 || item.addons.length > 0) {
      openCustomize(item);
      return;
    }
    addLineToCart({
      uid: `${item.id}_${Date.now()}`,
      menuItem: item,
      addons: [],
      removedIngredients: [],
      specialInstructions: "",
      quantity: 1,
    });
  }

  function addLineToCart(line: CartLine) {
    setCart((prev) => [...prev, line]);
    setCustomizingItem(null);
  }

  function updateCartQty(uid: string, delta: number) {
    setCart((prev) =>
      prev
        .map((c) => (c.uid === uid ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  }

  function lineUnitPrice(line: CartLine): number {
    const base = line.menuItem.price + (line.variant?.price_delta || 0);
    const addonsSum = line.addons.reduce((s, a) => s + a.price, 0);
    return Math.max(0, base + addonsSum);
  }

  const cartSubtotal = cart.reduce((s, c) => s + lineUnitPrice(c) * c.quantity, 0);
  const cartTax = Math.round(cartSubtotal * data.restaurant.tax_rate * 100) / 100;
  const cartSvc = Math.round(cartSubtotal * data.restaurant.service_charge_rate * 100) / 100;
  const cartTotal = Math.round((cartSubtotal + cartTax + cartSvc) * 100) / 100;
  const cartCount = cart.reduce((s, c) => s + c.quantity, 0);

  async function handleSubmitOrder() {
    if (cart.length === 0 || submitting) return;
    setSubmitting(true);
    setErrorBanner(null);

    try {
      const resp = await fetch("/api/public/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurantId: data.restaurant.id,
          tableId: data.table.id,
          sessionId: data.session.id,
          idempotencyKey,
          items: cart.map((c) => ({
            menuItemId: c.menuItem.id,
            variantId: c.variant?.id,
            addonIds: c.addons.map((a) => a.id),
            removedIngredients: c.removedIngredients,
            specialInstructions: c.specialInstructions || undefined,
            quantity: c.quantity,
          })),
        }),
      });
      const resData = await resp.json();
      if (!resp.ok) {
        setErrorBanner(resData.error || "Failed to place order");
        return;
      }

      setCart([]);
      setCartOpen(false);
      setIdempotencyKey(`ord_${Date.now()}_${Math.random().toString(36).slice(2)}`);
      setOrderBanner(
        `Order ${resData.order.order_number} (Batch #${resData.order.batch_number}) sent to the kitchen!`
      );

      // Refresh session immediately
      const refreshed = await fetch(`/api/public/table/${slug}/${token}`);
      if (refreshed.ok) {
        setData(await refreshed.json());
      }
    } catch {
      setErrorBanner("Network error while sending order. Please retry.");
    } finally {
      setSubmitting(false);
    }
  }

  async function sendWaiterRequest(
    requestType: "CALL_WAITER" | "WATER" | "CUTLERY" | "ASSISTANCE" | "BILL"
  ) {
    try {
      const res = await fetch("/api/public/waiter-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurantId: data.restaurant.id,
          sessionId: data.session.id,
          tableId: data.table.id,
          requestType,
        }),
      });
      if (res.ok) {
        setServiceOpen(false);
        setBillOpen(false);
        if (requestType === "BILL") {
          setRoyalBillOpen(true);
          setOrderBanner(
            "Bill requested! Captain notified & your Royal Heritage Bill is ready."
          );
        } else {
          setOrderBanner("Request sent! A captain will be at your table shortly.");
        }
      }
    } catch {
      setErrorBanner("Could not send request.");
    }
  }

  const getItemName = (it: MenuItem) =>
    locale === "hi" && it.name_hi
      ? it.name_hi
      : locale === "mr" && it.name_mr
      ? it.name_mr
      : it.name;

  const getCatName = (c: Category) =>
    locale === "hi" && c.name_hi
      ? c.name_hi
      : locale === "mr" && c.name_mr
      ? c.name_mr
      : c.name;

  const isSessionClosed =
    data.session.status === "CLOSED" || data.session.status === "PAID";

  return (
    <div className="min-h-screen bg-[#171615] pb-28 text-[#F5F0E8]">
      <DemoBar tables={tables} currentRoute="menu" />

      {/* Sticky Table Header */}
      <header className="sticky top-0 z-30 border-b border-[#C5A46D]/20 bg-[#211812]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center border border-[#C5A46D]/40 bg-[#171615]">
              <Crown className="h-5 w-5 text-[#C5A46D]" />
            </div>
            <div>
              <h1 className="font-serif text-lg leading-none text-[#F5F0E8]">
                {data.restaurant.name}
              </h1>
              <div className="mt-1 flex items-center gap-2 text-xs">
                <span className="bg-[#C5A46D] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#171615]">
                  {data.table.label}
                </span>
                <span className="text-[#D9CCBA]/70">{data.table.zone}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Language Switcher */}
            <div className="flex items-center border border-[#C5A46D]/30 bg-[#171615] px-2 py-1 text-[11px]">
              <Globe className="h-3.5 w-3.5 text-[#C5A46D] mr-1" />
              <select
                value={locale}
                onChange={(e) => setLocale(e.target.value as LocaleCode)}
                aria-label="Select language"
                className="bg-transparent text-[#F5F0E8] focus:outline-none cursor-pointer"
              >
                <option value="en" className="bg-[#171615]">EN</option>
                <option value="hi" className="bg-[#171615]">हिन्दी</option>
                <option value="mr" className="bg-[#171615]">मराठी</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setServiceOpen(true)}
              className="inline-flex items-center gap-1.5 border border-[#C5A46D]/40 px-3 py-1.5 text-xs text-[#C5A46D] hover:bg-[#C5A46D] hover:text-[#171615] transition cursor-pointer"
            >
              <Bell className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.callWaiter}</span>
            </button>

            <button
              type="button"
              onClick={() => setBillOpen(true)}
              className="inline-flex items-center gap-1.5 border border-[#C5A46D]/40 px-3 py-1.5 text-xs text-[#F5F0E8] hover:border-[#C5A46D] transition cursor-pointer"
            >
              <Receipt className="h-3.5 w-3.5 text-[#C5A46D]" />
              <span>{data.orders.length}</span>
            </button>
          </div>
        </div>

        {/* Search & Dietary Filter Bar */}
        <div className="mx-auto max-w-4xl px-4 pb-3 space-y-2.5">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C5A46D]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full border border-[#C5A46D]/25 bg-[#171615] py-2.5 pl-10 pr-4 text-sm text-[#F5F0E8] placeholder:text-[#D9CCBA]/40 focus:border-[#C5A46D] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {(["all", "veg", "non_veg", "vegan"] as const).map((df) => (
              <button
                key={df}
                type="button"
                onClick={() => setDietFilter(df)}
                className={`px-3 py-1 text-[11px] uppercase tracking-wider border whitespace-nowrap cursor-pointer ${
                  dietFilter === df
                    ? "border-[#C5A46D] bg-[#C5A46D] text-[#171615] font-semibold"
                    : "border-[#C5A46D]/20 text-[#D9CCBA]"
                }`}
              >
                {df === "all" ? t.allCategories : df === "non_veg" ? "Non-Veg" : df}
              </button>
            ))}
            <span className="mx-1 h-4 w-px bg-[#C5A46D]/20" />
            <button
              type="button"
              onClick={() => setSelectedCat("all")}
              className={`px-3 py-1 text-[11px] uppercase tracking-wider whitespace-nowrap cursor-pointer ${
                selectedCat === "all"
                  ? "text-[#C5A46D] underline underline-offset-4 font-semibold"
                  : "text-[#D9CCBA]/70"
              }`}
            >
              {t.allCategories}
            </button>
            {data.menu.categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCat(cat.id)}
                className={`px-3 py-1 text-[11px] uppercase tracking-wider whitespace-nowrap cursor-pointer ${
                  selectedCat === cat.id
                    ? "text-[#C5A46D] underline underline-offset-4 font-semibold"
                    : "text-[#D9CCBA]/70"
                }`}
              >
                {getCatName(cat)}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Banners + Guest Name & Phone Capture */}
      <div className="mx-auto max-w-4xl px-4 pt-4 space-y-3">
        <div className="border border-[#C5A46D]/25 bg-[#211812]/80 p-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-[11px] uppercase tracking-wider text-[#C5A46D] font-semibold">
            Guest Details (For Royal Bill &amp; Loyalty Points)
          </span>
          <div className="flex flex-1 gap-2 sm:max-w-md">
            <input
              type="text"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Your Name"
              className="w-1/2 border border-[#C5A46D]/25 bg-[#171615] px-3 py-1.5 text-xs text-[#F5F0E8] placeholder:text-[#D9CCBA]/45 focus:border-[#C5A46D] focus:outline-none"
            />
            <input
              type="tel"
              value={guestPhone}
              onChange={(e) => setGuestPhone(e.target.value)}
              placeholder="Phone No. (10 digits)"
              className="w-1/2 border border-[#C5A46D]/25 bg-[#171615] px-3 py-1.5 text-xs text-[#F5F0E8] placeholder:text-[#D9CCBA]/45 focus:border-[#C5A46D] focus:outline-none"
            />
          </div>
        </div>
        {orderBanner && (
          <div className="flex items-center justify-between border border-emerald-500/40 bg-emerald-950/50 px-4 py-3 text-sm text-emerald-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{orderBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setOrderBanner(null)}
              className="text-xs underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}
        {errorBanner && (
          <div className="flex items-center justify-between border border-red-500/40 bg-red-950/50 px-4 py-3 text-sm text-red-200">
            <span>{errorBanner}</span>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="text-xs underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}
        {isSessionClosed && (
          <div className="border border-[#C5A46D] bg-[#211812] p-4 text-sm text-[#C5A46D]">
            This table session is marked {data.session.status}. Please ask your captain
            to close and start a fresh session if you wish to order again.
          </div>
        )}
      </div>

      {/* Menu Items List */}
      <main className="mx-auto max-w-4xl px-4 pt-4 grid gap-4 sm:grid-cols-2">
        {filteredItems.map((item) => (
          <div
            key={item.id}
            className={`flex gap-4 border border-[#C5A46D]/15 bg-[#211812]/70 p-4 transition ${
              !item.is_available ? "opacity-55" : "hover:border-[#C5A46D]/45"
            }`}
          >
            <div className="relative h-28 w-28 shrink-0 overflow-hidden bg-[#171615]">
              <img
                src={item.image_url}
                alt={item.name}
                loading="lazy"
                className="h-full w-full object-cover"
              />
              {item.is_bestseller && (
                <span className="absolute left-1.5 top-1.5 bg-[#C5A46D] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#171615]">
                  {t.bestseller}
                </span>
              )}
            </div>

            <div className="flex flex-1 flex-col justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-block h-2.5 w-2.5 rounded-full ${
                      item.dietary_type === "non_veg" ? "bg-red-500" : "bg-emerald-500"
                    }`}
                  />
                  <h3 className="font-serif text-lg leading-snug text-[#F5F0E8]">
                    {getItemName(item)}
                  </h3>
                </div>
                <p className="mt-1 text-xs text-[#D9CCBA]/75 line-clamp-2">
                  {item.description}
                </p>
                {item.allergens.length > 0 && (
                  <p className="mt-1 text-[10px] text-[#74765E]">
                    Allergens: {item.allergens.join(", ")}
                  </p>
                )}
              </div>

              <div className="mt-3 flex items-center justify-between">
                <span className="font-serif text-lg font-semibold text-[#C5A46D]">
                  {data.restaurant.currency_symbol}
                  {item.price}
                </span>
                <button
                  type="button"
                  disabled={!item.is_available || isSessionClosed}
                  onClick={() => quickAdd(item)}
                  className="inline-flex items-center gap-1 border border-[#C5A46D] bg-[#C5A46D]/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#C5A46D] transition hover:bg-[#C5A46D] hover:text-[#171615] disabled:opacity-40 cursor-pointer"
                >
                  {item.is_available ? (
                    <>
                      <Plus className="h-3.5 w-3.5" />
                      <span>{t.addToCart}</span>
                    </>
                  ) : (
                    <span>{t.unavailable}</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        ))}
      </main>

      {/* Floating Bottom Cart & Bill Bar */}
      <div className="fixed bottom-0 inset-x-0 z-30 border-t border-[#C5A46D]/30 bg-[#120E0B]/95 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setBillOpen(true)}
            className="flex items-center gap-2 border border-[#C5A46D]/35 px-4 py-3 text-xs uppercase tracking-wider text-[#D9CCBA] cursor-pointer"
          >
            <Receipt className="h-4 w-4 text-[#C5A46D]" />
            <span>
              {t.myOrders}: {data.restaurant.currency_symbol}
              {data.invoice?.total_amount ?? 0}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex flex-1 items-center justify-between bg-[#C5A46D] px-5 py-3 text-xs font-bold uppercase tracking-[0.16em] text-[#171615] cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <ShoppingBag className="h-4 w-4" />
              {t.viewCart} ({cartCount})
            </span>
            <span>
              {data.restaurant.currency_symbol}
              {cartTotal}
            </span>
          </button>
        </div>
      </div>

      {/* Product Customisation Modal */}
      <AnimatePresence>
        {customizingItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-0 sm:p-4"
            onClick={() => setCustomizingItem(null)}
          >
            <motion.div
              initial={{ y: 40 }}
              animate={{ y: 0 }}
              exit={{ y: 40 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg max-h-[90vh] overflow-y-auto border border-[#C5A46D]/30 bg-[#171615] p-6"
            >
              <div className="flex items-start justify-between border-b border-[#C5A46D]/20 pb-4">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#C5A46D]">
                    {t.customize}
                  </p>
                  <h3 className="font-serif text-2xl text-[#F5F0E8]">
                    {getItemName(customizingItem)}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setCustomizingItem(null)}
                  className="p-1 text-[#D9CCBA] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {customizingItem.variants.length > 0 && (
                <div className="mt-5">
                  <p className="text-xs uppercase tracking-widest text-[#C5A46D] mb-2.5">
                    Select Size / Variant *
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {customizingItem.variants.map((v) => {
                      const active = selVariant?.id === v.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setSelVariant(v)}
                          className={`border p-3 text-left text-xs transition cursor-pointer ${
                            active
                              ? "border-[#C5A46D] bg-[#C5A46D]/15 text-[#F5F0E8]"
                              : "border-[#C5A46D]/20 text-[#D9CCBA]"
                          }`}
                        >
                          <div className="font-semibold">{v.name}</div>
                          <div className="text-[#C5A46D] mt-0.5">
                            {data.restaurant.currency_symbol}
                            {customizingItem.price + v.price_delta}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {customizingItem.addons.length > 0 && (
                <div className="mt-5">
                  <p className="text-xs uppercase tracking-widest text-[#C5A46D] mb-2.5">
                    Add-Ons &amp; Extra Toppings
                  </p>
                  <div className="space-y-2">
                    {customizingItem.addons.map((ad) => {
                      const checked = selAddons.some((a) => a.id === ad.id);
                      return (
                        <button
                          key={ad.id}
                          type="button"
                          onClick={() =>
                            setSelAddons((prev) =>
                              checked ? prev.filter((a) => a.id !== ad.id) : [...prev, ad]
                            )
                          }
                          className={`flex w-full items-center justify-between border px-3.5 py-2.5 text-xs cursor-pointer ${
                            checked
                              ? "border-[#C5A46D] bg-[#C5A46D]/15"
                              : "border-[#C5A46D]/20"
                          }`}
                        >
                          <span>{ad.name}</span>
                          <span className="text-[#C5A46D]">
                            +{data.restaurant.currency_symbol}
                            {ad.price}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="mt-5">
                <p className="text-xs uppercase tracking-widest text-[#C5A46D] mb-2.5">
                  Preferences / Removals
                </p>
                <div className="flex flex-wrap gap-2">
                  {REMOVAL_OPTIONS.map((rem) => {
                    const active = selRemovals.includes(rem);
                    return (
                      <button
                        key={rem}
                        type="button"
                        onClick={() =>
                          setSelRemovals((prev) =>
                            active ? prev.filter((r) => r !== rem) : [...prev, rem]
                          )
                        }
                        className={`border px-3 py-1 text-xs cursor-pointer ${
                          active
                            ? "border-[#C5A46D] bg-[#C5A46D] text-[#171615] font-semibold"
                            : "border-[#C5A46D]/20 text-[#D9CCBA]"
                        }`}
                      >
                        {rem}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5">
                <label className="block text-xs uppercase tracking-widest text-[#C5A46D] mb-2">
                  Special Kitchen Instructions
                </label>
                <input
                  type="text"
                  value={selNotes}
                  onChange={(e) => setSelNotes(e.target.value)}
                  placeholder="e.g. Extra crispy, serve with hot chutney"
                  className="w-full border border-[#C5A46D]/25 bg-[#211812] px-3 py-2 text-sm text-[#F5F0E8] focus:border-[#C5A46D] focus:outline-none"
                />
              </div>

              <div className="mt-6 flex items-center justify-between gap-4 border-t border-[#C5A46D]/20 pt-5">
                <div className="flex items-center border border-[#C5A46D]/30">
                  <button
                    type="button"
                    onClick={() => setSelQty((q) => Math.max(1, q - 1))}
                    className="p-2.5 text-[#C5A46D] cursor-pointer"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="px-4 text-sm font-semibold">{selQty}</span>
                  <button
                    type="button"
                    onClick={() => setSelQty((q) => q + 1)}
                    className="p-2.5 text-[#C5A46D] cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    addLineToCart({
                      uid: `${customizingItem.id}_${Date.now()}`,
                      menuItem: customizingItem,
                      variant: selVariant,
                      addons: selAddons,
                      removedIngredients: selRemovals,
                      specialInstructions: selNotes,
                      quantity: selQty,
                    })
                  }
                  className="flex-1 bg-[#C5A46D] py-3.5 text-xs font-bold uppercase tracking-[0.18em] text-[#171615] cursor-pointer"
                >
                  {t.add} · {data.restaurant.currency_symbol}
                  {(customizingItem.price +
                    (selVariant?.price_delta || 0) +
                    selAddons.reduce((s, a) => s + a.price, 0)) *
                    selQty}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cart Drawer */}
      <AnimatePresence>
        {cartOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex justify-end bg-black/80"
            onClick={() => setCartOpen(false)}
          >
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-md flex-col bg-[#171615] border-l border-[#C5A46D]/25"
            >
              <div className="flex items-center justify-between border-b border-[#C5A46D]/20 px-6 py-5">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#C5A46D]">
                    {data.table.label} · Batch #{data.orders.length + 1}
                  </p>
                  <h3 className="font-serif text-2xl text-[#F5F0E8]">Your Order Cart</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setCartOpen(false)}
                  className="p-1 text-[#D9CCBA] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {cart.length === 0 ? (
                  <div className="py-16 text-center text-sm text-[#D9CCBA]/70">
                    <UtensilsCrossed className="mx-auto h-8 w-8 text-[#C5A46D]/50 mb-3" />
                    <p>{t.emptyCart}</p>
                  </div>
                ) : (
                  cart.map((line) => (
                    <div
                      key={line.uid}
                      className="border border-[#C5A46D]/20 bg-[#211812] p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-serif text-lg text-[#F5F0E8]">
                            {getItemName(line.menuItem)}
                          </h4>
                          {line.variant && (
                            <p className="text-xs text-[#C5A46D]">{line.variant.name}</p>
                          )}
                          {line.addons.length > 0 && (
                            <p className="text-[11px] text-[#D9CCBA]/70">
                              + {line.addons.map((a) => a.name).join(", ")}
                            </p>
                          )}
                          {line.removedIngredients.length > 0 && (
                            <p className="text-[11px] text-amber-300/80">
                              {line.removedIngredients.join(", ")}
                            </p>
                          )}
                          {line.specialInstructions && (
                            <p className="mt-1 text-[11px] italic text-[#D9CCBA]/60">
                              &ldquo;{line.specialInstructions}&rdquo;
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setCart((p) => p.filter((c) => c.uid !== line.uid))
                          }
                          className="text-red-400/70 hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-center border border-[#C5A46D]/30">
                          <button
                            type="button"
                            onClick={() => updateCartQty(line.uid, -1)}
                            className="p-1.5 text-[#C5A46D] cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="px-3 text-xs font-semibold">
                            {line.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(line.uid, 1)}
                            className="p-1.5 text-[#C5A46D] cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <span className="font-serif text-lg text-[#C5A46D]">
                          {data.restaurant.currency_symbol}
                          {lineUnitPrice(line) * line.quantity}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {cart.length > 0 && (
                <div className="border-t border-[#C5A46D]/25 bg-[#211812] p-6 space-y-2 text-sm">
                  <div className="flex justify-between text-[#D9CCBA]">
                    <span>{t.subtotal}</span>
                    <span>
                      {data.restaurant.currency_symbol}
                      {cartSubtotal}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs text-[#D9CCBA]/75">
                    <span>
                      {data.restaurant.tax_name} ({data.restaurant.tax_rate * 100}%)
                    </span>
                    <span>
                      {data.restaurant.currency_symbol}
                      {cartTax}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs text-[#D9CCBA]/75">
                    <span>
                      Service Charge ({data.restaurant.service_charge_rate * 100}%)
                    </span>
                    <span>
                      {data.restaurant.currency_symbol}
                      {cartSvc}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[#C5A46D]/20 pt-3 font-serif text-xl text-[#F5F0E8]">
                    <span>{t.total}</span>
                    <span className="text-[#C5A46D]">
                      {data.restaurant.currency_symbol}
                      {cartTotal}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={submitting || isSessionClosed}
                    onClick={handleSubmitOrder}
                    className="mt-4 w-full bg-[#C5A46D] py-4 text-xs font-bold uppercase tracking-[0.2em] text-[#171615] transition hover:bg-[#D9CCBA] disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? "Sending to Kitchen..." : t.placeOrder}
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Consolidated Session Orders & Bill Drawer */}
      <AnimatePresence>
        {billOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex justify-end bg-black/80"
            onClick={() => setBillOpen(false)}
          >
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-md flex-col bg-[#171615] border-l border-[#C5A46D]/25"
            >
              <div className="flex items-center justify-between border-b border-[#C5A46D]/20 px-6 py-5">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#C5A46D]">
                    {t.activeSession} · {data.session.status}
                  </p>
                  <h3 className="font-serif text-2xl text-[#F5F0E8]">
                    {data.table.label} — Orders &amp; Bill
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setBillOpen(false)}
                  className="p-1 text-[#D9CCBA] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {data.orders.length === 0 ? (
                  <p className="py-10 text-center text-sm text-[#D9CCBA]/70">
                    No orders placed in this session yet.
                  </p>
                ) : (
                  data.orders.map((ord) => {
                    const steps = ["NEW", "ACCEPTED", "PREPARING", "READY", "SERVED"];
                    const curIdx = steps.indexOf(ord.status);
                    return (
                      <div
                        key={ord.id}
                        className="border border-[#C5A46D]/20 bg-[#211812] p-4"
                      >
                        <div className="flex items-center justify-between border-b border-[#C5A46D]/15 pb-2">
                          <span className="font-serif text-lg text-[#F5F0E8]">
                            {ord.order_number} · Batch #{ord.batch_number}
                          </span>
                          <span className="bg-[#C5A46D]/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#C5A46D]">
                            {ord.status}
                          </span>
                        </div>

                        {/* Live 5-Step Kitchen Journey Tracker */}
                        <div className="mt-3 grid grid-cols-5 gap-1 text-[9px] uppercase tracking-wider text-center">
                          {steps.map((st, idx) => (
                            <div
                              key={st}
                              className={`py-1 border ${
                                idx <= curIdx
                                  ? "border-[#C5A46D] bg-[#C5A46D] text-[#171615] font-bold"
                                  : "border-[#C5A46D]/20 text-[#D9CCBA]/45"
                              }`}
                            >
                              {st}
                            </div>
                          ))}
                        </div>

                        <div className="mt-3 space-y-1.5 text-xs">
                          {ord.items.map((oi) => (
                            <div key={oi.id} className="flex justify-between text-[#D9CCBA]">
                              <span>
                                {oi.quantity}× {oi.item_name}
                                {oi.variant_name ? ` (${oi.variant_name})` : ""}
                              </span>
                              <span>
                                {data.restaurant.currency_symbol}
                                {oi.line_total}
                              </span>
                            </div>
                          ))}
                        </div>

                        {ord.status !== "SERVED" && (
                          <button
                            type="button"
                            onClick={async () => {
                              await fetch("/api/public/demo-advance", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  restaurantId: data.restaurant.id,
                                  orderId: ord.id,
                                }),
                              });
                              const refreshed = await fetch(
                                `/api/public/table/${slug}/${token}`
                              );
                              if (refreshed.ok) setData(await refreshed.json());
                            }}
                            className="mt-3 w-full border border-[#C5A46D]/40 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#C5A46D] hover:bg-[#C5A46D] hover:text-[#171615] transition cursor-pointer"
                          >
                            Demo: Advance Kitchen Step →
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {data.invoice && (
                <div className="border-t border-[#C5A46D]/25 bg-[#211812] p-6 space-y-2 text-sm">
                  <div className="flex justify-between text-xs text-[#C5A46D] mb-2">
                    <span>Invoice: {data.invoice.invoice_number}</span>
                    <span>{data.invoice.status}</span>
                  </div>
                  <div className="flex justify-between text-[#D9CCBA]">
                    <span>Consolidated Subtotal</span>
                    <span>
                      {data.restaurant.currency_symbol}
                      {data.invoice.subtotal}
                    </span>
                  </div>
                  {data.invoice.discount_amount > 0 && (
                    <div className="flex justify-between text-emerald-400">
                      <span>Discount</span>
                      <span>
                        -{data.restaurant.currency_symbol}
                        {data.invoice.discount_amount}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-xs text-[#D9CCBA]/75">
                    <span>{data.restaurant.tax_name}</span>
                    <span>
                      {data.restaurant.currency_symbol}
                      {data.invoice.tax_amount}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs text-[#D9CCBA]/75">
                    <span>Service Charge</span>
                    <span>
                      {data.restaurant.currency_symbol}
                      {data.invoice.service_charge}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[#C5A46D]/20 pt-3 font-serif text-xl text-[#F5F0E8]">
                    <span>Total Consolidated Bill</span>
                    <span className="text-[#C5A46D]">
                      {data.restaurant.currency_symbol}
                      {data.invoice.total_amount}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={data.orders.length === 0}
                      onClick={() => {
                        setBillOpen(false);
                        setRoyalBillOpen(true);
                      }}
                      className="bg-[#C5A46D] py-3.5 text-xs font-bold uppercase tracking-[0.16em] text-[#171615] disabled:opacity-40 cursor-pointer"
                    >
                      Royal Bill &amp; Pay
                    </button>
                    <button
                      type="button"
                      disabled={data.orders.length === 0 || isSessionClosed}
                      onClick={() => sendWaiterRequest("BILL")}
                      className="border border-[#C5A46D] py-3.5 text-xs font-bold uppercase tracking-[0.16em] text-[#C5A46D] disabled:opacity-40 cursor-pointer"
                    >
                      {t.requestBill}
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Royal Heritage Parchment Bill & UPI/Cash/Loyalty Modal */}
      {royalBillOpen && data.invoice && (
        <RoyalBillModal
          restaurantId={data.restaurant.id}
          restaurantName={data.restaurant.name}
          currencySymbol={data.restaurant.currency_symbol}
          tableLabel={data.table.label}
          sessionId={data.session.id}
          orders={data.orders}
          invoice={data.invoice}
          initialGuestName={guestName}
          initialPhone={guestPhone}
          onClose={() => setRoyalBillOpen(false)}
          onSettled={async () => {
            const refreshed = await fetch(`/api/public/table/${slug}/${token}`);
            if (refreshed.ok) setData(await refreshed.json());
          }}
        />
      )}

      {/* Customer Service / Waiter Request Modal */}
      <AnimatePresence>
        {serviceOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
            onClick={() => setServiceOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm border border-[#C5A46D]/30 bg-[#171615] p-6"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[#C5A46D]/20">
                <h3 className="font-serif text-2xl text-[#F5F0E8]">Table Assistance</h3>
                <button
                  type="button"
                  onClick={() => setServiceOpen(false)}
                  className="text-[#D9CCBA] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-4 grid gap-2.5">
                {[
                  { type: "CALL_WAITER" as const, label: "Call Captain / Waiter" },
                  { type: "WATER" as const, label: "Request Chilled Water" },
                  { type: "CUTLERY" as const, label: "Request Extra Cutlery & Napkins" },
                  { type: "ASSISTANCE" as const, label: "General Assistance" },
                  { type: "BILL" as const, label: "Request Final Consolidated Bill" },
                ].map((opt) => (
                  <button
                    key={opt.type}
                    type="button"
                    onClick={() => sendWaiterRequest(opt.type)}
                    className="w-full border border-[#C5A46D]/25 bg-[#211812] px-4 py-3 text-left text-sm text-[#F5F0E8] hover:border-[#C5A46D] hover:text-[#C5A46D] transition cursor-pointer"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
