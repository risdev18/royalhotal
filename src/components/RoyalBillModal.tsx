"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import QRCode from "qrcode";
import {
  Crown,
  X,
  QrCode,
  Banknote,
  CreditCard,
  Gift,
  Printer,
  Sparkles,
  Store,
} from "lucide-react";

interface RoyalBillProps {
  restaurantId: string;
  restaurantName: string;
  currencySymbol: string;
  tableLabel: string;
  sessionId: string;
  orders: {
    id: string;
    order_number: string;
    batch_number: number;
    items: { item_name: string; quantity: number; line_total: number; variant_name?: string }[];
  }[];
  invoice: {
    invoice_number: string;
    subtotal: number;
    discount_amount: number;
    tax_amount: number;
    service_charge: number;
    total_amount: number;
    paid_amount: number;
    status: string;
  };
  initialPhone?: string;
  initialGuestName?: string;
  onClose: () => void;
  onSettled: () => void;
}

export function RoyalBillModal({
  restaurantId,
  restaurantName,
  currencySymbol,
  tableLabel,
  sessionId,
  orders,
  invoice,
  initialPhone = "",
  initialGuestName = "",
  onClose,
  onSettled,
}: RoyalBillProps) {
  const [payMethod, setPayMethod] = useState<"UPI" | "CASH" | "CARD">("UPI");
  const [upiQr, setUpiQr] = useState<string>("");
  const [phone, setPhone] = useState(initialPhone);
  const [guestName, setGuestName] = useState(initialGuestName);
  const [loyaltyBalance, setLoyaltyBalance] = useState<number | null>(null);
  const [redeemPoints, setRedeemPoints] = useState(false);
  const [ownerCashPin, setOwnerCashPin] = useState("");
  const [processing, setProcessing] = useState(false);
  const [settledResult, setSettledResult] = useState<{
    earnedPts: number;
    newBalance: number;
    redeemedPts: number;
  } | null>(null);

  const effectiveDiscount =
    redeemPoints && loyaltyBalance
      ? Math.min(loyaltyBalance, Math.floor(invoice.subtotal))
      : invoice.discount_amount;

  const estimatedTotal = Math.max(
    0,
    Math.round(
      (invoice.subtotal -
        effectiveDiscount +
        (invoice.subtotal - effectiveDiscount) * 0.1) *
        100
    ) / 100
  );

  // Generate real UPI QR code whenever UPI is selected or total changes
  useEffect(() => {
    const upiUri = `upi://pay?pa=theroyalfamily@upi&pn=${encodeURIComponent(
      restaurantName
    )}&am=${estimatedTotal.toFixed(2)}&cu=INR&tn=${encodeURIComponent(
      `${invoice.invoice_number} ${tableLabel}`
    )}`;
    QRCode.toDataURL(upiUri, { width: 220, margin: 1 }).then(setUpiQr);
  }, [estimatedTotal, invoice.invoice_number, restaurantName, tableLabel]);

  // Check loyalty points when phone is entered
  useEffect(() => {
    const clean = phone.replace(/\s+/g, "");
    if (clean.length < 10) {
      setLoyaltyBalance(null);
      return;
    }
    fetch(`/api/public/loyalty?phone=${encodeURIComponent(clean)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.account) {
          setLoyaltyBalance(d.account.points_balance);
          if (d.account.guest_name && !guestName) {
            setGuestName(d.account.guest_name);
          }
        } else {
          setLoyaltyBalance(0);
        }
      })
      .catch(() => {});
  }, [phone, guestName]);

  async function handleSettle() {
    if (processing) return;
    setProcessing(true);
    try {
      const res = await fetch("/api/public/loyalty", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurantId,
          sessionId,
          method: payMethod,
          phone: phone.trim() || undefined,
          guestName: guestName.trim() || undefined,
          redeemPoints,
          referenceCode:
            payMethod === "CASH" && ownerCashPin
              ? `OWNER-CASH-${ownerCashPin}`
              : undefined,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setSettledResult(
          data.loyalty || { earnedPts: 0, newBalance: 0, redeemedPts: 0 }
        );
        onSettled();
      }
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-[#F6EFE2] text-[#241911] p-6 sm:p-10 shadow-2xl border-4 border-double border-[#B8924A]"
      >
        {/* Decorative Royal Corners */}
        <div className="pointer-events-none absolute inset-3 border border-[#B8924A]/40" />

        <button
          type="button"
          onClick={onClose}
          className="absolute right-5 top-5 z-10 p-1.5 text-[#5c432c] hover:text-[#241911] cursor-pointer"
          aria-label="Close Royal Bill"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Ancient Royal Header */}
        <div className="relative text-center border-b-2 border-[#B8924A]/50 pb-5">
          <Crown className="mx-auto h-7 w-7 text-[#9C7632]" />
          <p className="mt-1 text-[10px] uppercase tracking-[0.35em] text-[#7D5E29]">
            Royal Hospitality · Est. Palghar
          </p>
          <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-semibold tracking-wide text-[#241911]">
            {restaurantName}
          </h2>
          <p className="mt-1 text-[11px] text-[#5c432c]">
            Paanchbatti, Mahim Rd, Above Dominos, Palghar West · +91 83299 21125
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs font-medium text-[#5c432c]">
            <span className="border border-[#B8924A] px-3 py-0.5 uppercase tracking-wider">
              {tableLabel}
            </span>
            {guestName && (
              <span className="font-semibold text-[#241911]">
                Guest: {guestName} {phone ? `(${phone})` : ""}
              </span>
            )}
            <span>Folio: {invoice.invoice_number}</span>
            <span className="uppercase font-bold text-[#9C7632]">
              {settledResult ? "PAID & SEALED" : invoice.status}
            </span>
          </div>
        </div>

        {/* Itemized Royal Ledger */}
        <div className="relative mt-5 space-y-3 border-b border-[#B8924A]/40 pb-5 text-sm">
          {orders.map((ord) => (
            <div key={ord.id}>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#8E6A2C] mb-1">
                {ord.order_number} · Batch #{ord.batch_number}
              </p>
              {ord.items.map((it, idx) => (
                <div key={idx} className="flex justify-between py-0.5">
                  <span>
                    {it.quantity} × {it.item_name}
                    {it.variant_name ? ` (${it.variant_name})` : ""}
                  </span>
                  <span className="font-medium">
                    {currencySymbol}
                    {it.line_total.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* Totals */}
        <div className="relative mt-4 space-y-1.5 text-sm border-b-2 border-[#B8924A]/50 pb-5">
          <div className="flex justify-between text-[#5c432c]">
            <span>Royal Feast Subtotal</span>
            <span>
              {currencySymbol}
              {invoice.subtotal.toFixed(2)}
            </span>
          </div>
          {effectiveDiscount > 0 && (
            <div className="flex justify-between text-emerald-800 font-medium">
              <span>Royal Loyalty / Privilege Discount</span>
              <span>
                -{currencySymbol}
                {effectiveDiscount.toFixed(2)}
              </span>
            </div>
          )}
          <div className="flex justify-between text-xs text-[#6e543b]">
            <span>GST (5%) &amp; Royal Service Charge (5%)</span>
            <span>
              {currencySymbol}
              {(
                Math.max(0, invoice.subtotal - effectiveDiscount) * 0.1
              ).toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between pt-2 font-serif text-2xl font-bold text-[#241911]">
            <span>Grand Total Payable</span>
            <span className="text-[#8E6A2C]">
              {currencySymbol}
              {estimatedTotal.toFixed(2)}
            </span>
          </div>
        </div>

        {/* ROYAL LOYALTY POINTS & PAYMENT */}
        {!settledResult && invoice.status !== "PAID" ? (
          <div className="relative mt-6 space-y-5">
            {/* Loyalty Points Phone Entry */}
            <div className="border border-[#B8924A]/60 bg-[#EFE4CF] p-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#7D5E29]">
                <Gift className="h-4 w-4" />
                <span>Royal Loyalty Rewards (Earn 10% Points for Next Visit)</span>
              </div>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Enter Phone No. (e.g. 9820144512)"
                  className="border border-[#B8924A]/60 bg-[#FBF7EE] px-3 py-2 text-xs text-[#241911] focus:outline-none"
                />
                <input
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Guest Name (Optional)"
                  className="border border-[#B8924A]/60 bg-[#FBF7EE] px-3 py-2 text-xs text-[#241911] focus:outline-none"
                />
              </div>

              {loyaltyBalance !== null && (
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#241911]">
                    Available Balance: {loyaltyBalance} Royal Points (= {currencySymbol}
                    {loyaltyBalance})
                  </span>
                  {loyaltyBalance > 0 && (
                    <label className="inline-flex items-center gap-1.5 font-semibold text-emerald-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={redeemPoints}
                        onChange={(e) => setRedeemPoints(e.target.checked)}
                      />
                      Redeem Points Now
                    </label>
                  )}
                </div>
              )}
            </div>

            {/* Payment Mode Tabs */}
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#7D5E29] mb-2.5">
                Select Payment Mode
              </p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "UPI" as const, label: "UPI QR", icon: QrCode },
                  { id: "CASH" as const, label: "Cash (Owner)", icon: Banknote },
                  { id: "CARD" as const, label: "Card", icon: CreditCard },
                ].map((m) => {
                  const Icon = m.icon;
                  const active = payMethod === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPayMethod(m.id)}
                      className={`flex items-center justify-center gap-1.5 border py-2.5 text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                        active
                          ? "border-[#241911] bg-[#241911] text-[#F6EFE2]"
                          : "border-[#B8924A] bg-[#EFE4CF] text-[#241911]"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* UPI QR Display */}
            {payMethod === "UPI" && (
              <div className="flex flex-col items-center border border-[#B8924A]/60 bg-white p-5 text-center">
                {upiQr && <img src={upiQr} alt="UPI Payment QR" className="h-44 w-44" />}
                <p className="mt-2 text-xs font-semibold text-[#241911]">
                  Scan with GPay, PhonePe, Paytm or any UPI App
                </p>
                <p className="text-[11px] text-[#7D5E29]">
                  UPI ID: theroyalfamily@upi · Amount: {currencySymbol}
                  {estimatedTotal.toFixed(2)}
                </p>
              </div>
            )}

            {/* Cash Owner Confirmation */}
            {payMethod === "CASH" && (
              <div className="border border-[#B8924A]/60 bg-[#EFE4CF] p-4 space-y-2 text-xs">
                <p className="font-semibold text-[#241911]">
                  Cash Settlement — Hand cash to Captain or Counter Owner
                </p>
                <input
                  type="text"
                  value={ownerCashPin}
                  onChange={(e) => setOwnerCashPin(e.target.value)}
                  placeholder="Owner / Captain Receipt Note (e.g. Cash collected by Rajesh)"
                  className="w-full border border-[#B8924A]/60 bg-[#FBF7EE] px-3 py-2 text-xs text-[#241911]"
                />
              </div>
            )}

            {payMethod === "CARD" && (
              <div className="border border-[#B8924A]/60 bg-[#EFE4CF] p-4 text-xs text-[#241911]">
                Tap or insert your Visa / Mastercard / RuPay card at the table POS terminal.
              </div>
            )}

            <button
              type="button"
              disabled={processing}
              onClick={handleSettle}
              className="w-full bg-[#241911] py-4 text-xs font-bold uppercase tracking-[0.22em] text-[#F6EFE2] hover:bg-[#8E6A2C] transition disabled:opacity-50 cursor-pointer"
            >
              {processing
                ? "Recording Royal Settlement..."
                : payMethod === "CASH"
                ? `Owner Confirm Cash (${currencySymbol}${estimatedTotal.toFixed(2)})`
                : `Complete ${payMethod} Payment (${currencySymbol}${estimatedTotal.toFixed(2)})`}
            </button>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="relative mt-6 border-2 border-[#B8924A] bg-gradient-to-b from-[#EFE4CF] to-[#F6EFE2] p-6 text-center space-y-3"
          >
            {/* Animated Namaste / Joined Hands SVG */}
            <motion.div
              animate={{ scale: [1, 1.08, 1], y: [0, -3, 0] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
              className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#B8924A] bg-[#241911] text-[#C5A46D] shadow-lg"
            >
              <svg
                viewBox="0 0 64 64"
                className="h-9 w-9 fill-none stroke-current"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M32 10v8" />
                <path d="M22 14l3 6" />
                <path d="M42 14l-3 6" />
                <path d="M32 22c-3 5-6 12-6 20l6 4 6-4c0-8-3-15-6-20z" />
                <path d="M26 42l-7 8h26l-7-8" />
              </svg>
            </motion.div>

            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#8E6A2C]">
              Namaste · Royal Settlement Complete
            </p>
            <h3 className="font-serif text-3xl font-bold text-[#241911]">
              Thank You! Visit Again
            </h3>
            <p className="text-xs text-[#5c432c]">
              We are honoured to have served you at {restaurantName}.
            </p>

            {settledResult && settledResult.earnedPts > 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
                className="mx-auto inline-flex items-center gap-2 bg-[#241911] px-4 py-2 text-xs font-semibold text-[#C5A46D]"
              >
                <Sparkles className="h-4 w-4 shrink-0" />
                <span>
                  +{settledResult.earnedPts} Royal Points Rewarded! Balance:{" "}
                  {settledResult.newBalance} pts (Redeem on next visit)
                </span>
              </motion.div>
            ) : (
              <p className="text-[11px] text-[#7D5E29]">
                Tip: Enter your mobile number before paying to earn 10% Royal Loyalty Points!
              </p>
            )}

            <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 border border-[#241911] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#241911] hover:bg-[#241911] hover:text-[#F6EFE2] transition cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                Print Royal Folio
              </button>
              <Link
                href="/demo"
                className="inline-flex items-center gap-1.5 bg-[#241911] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#C5A46D] hover:bg-[#8E6A2C] hover:text-white transition"
              >
                <Store className="h-3.5 w-3.5" />
                See Shop Owner View →
              </Link>
            </div>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
