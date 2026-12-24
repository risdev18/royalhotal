"use client";

import React, { useState } from "react";
import { Crown, Lock, Mail } from "lucide-react";

export function StaffLoginCard({
  title = "Staff & Management Portal",
  onSuccess,
}: {
  title?: string;
  onSuccess: () => void;
}) {
  const [email, setEmail] = useState("demo@theroyalfamily.in");
  const [password, setPassword] = useState("RoyalDemo#2026");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid credentials");
      } else {
        onSuccess();
      }
    } catch {
      setError("Network error while signing in");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto my-12 w-full max-w-md border border-[#C5A46D]/30 bg-[#211812] p-8 shadow-2xl">
      <div className="text-center">
        <Crown className="mx-auto h-7 w-7 text-[#C5A46D]" />
        <p className="mt-2 text-[10px] uppercase tracking-[0.25em] text-[#C5A46D]">
          OMBRIX Hospitality OS
        </p>
        <h2 className="mt-1 font-serif text-3xl text-[#F5F0E8]">{title}</h2>
      </div>

      <div className="mt-6 border border-[#C5A46D]/20 bg-[#171615] p-3 text-xs text-[#D9CCBA]">
        <p className="font-semibold text-[#C5A46D] mb-1.5">Demo Quick-Fill Accounts:</p>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => {
              setEmail("demo@theroyalfamily.in");
              setPassword("RoyalDemo#2026");
            }}
            className="border border-[#C5A46D]/30 px-2 py-1 hover:bg-[#C5A46D] hover:text-[#171615] transition cursor-pointer"
          >
            Owner / Admin
          </button>
          <button
            type="button"
            onClick={() => {
              setEmail("kitchen@theroyalfamily.in");
              setPassword("Kitchen#2026");
            }}
            className="border border-[#C5A46D]/30 px-2 py-1 hover:bg-[#C5A46D] hover:text-[#171615] transition cursor-pointer"
          >
            Kitchen Chef
          </button>
          <button
            type="button"
            onClick={() => {
              setEmail("waiter@theroyalfamily.in");
              setPassword("Waiter#2026");
            }}
            className="border border-[#C5A46D]/30 px-2 py-1 hover:bg-[#C5A46D] hover:text-[#171615] transition cursor-pointer"
          >
            Waiter Captain
          </button>
        </div>
      </div>

      <form onSubmit={handleLogin} className="mt-6 space-y-4">
        <div>
          <label className="block text-[11px] uppercase tracking-widest text-[#C5A46D] mb-1.5">
            Staff Email
          </label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C5A46D]/70" />
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-[#C5A46D]/25 bg-[#171615] py-2.5 pl-10 pr-3 text-sm text-[#F5F0E8] focus:border-[#C5A46D] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] uppercase tracking-widest text-[#C5A46D] mb-1.5">
            Password
          </label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C5A46D]/70" />
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-[#C5A46D]/25 bg-[#171615] py-2.5 pl-10 pr-3 text-sm text-[#F5F0E8] focus:border-[#C5A46D] focus:outline-none"
            />
          </div>
        </div>

        {error && (
          <p className="border border-red-500/40 bg-red-950/40 px-3 py-2 text-xs text-red-200">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#C5A46D] py-3.5 text-xs font-bold uppercase tracking-[0.2em] text-[#171615] hover:bg-[#D9CCBA] transition disabled:opacity-50 cursor-pointer"
        >
          {loading ? "Signing In..." : "Sign In to Dashboard"}
        </button>
      </form>
    </div>
  );
}
