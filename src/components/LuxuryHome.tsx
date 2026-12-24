"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useScroll, useSpring } from "framer-motion";
import {
  Crown,
  MapPin,
  Phone,
  Clock,
  Star,
  Menu as MenuIcon,
  X,
  Utensils,
  Sparkles,
  CheckCircle2,
  QrCode,
  ExternalLink,
  MessageCircle,
} from "lucide-react";
import { DemoBar, DemoTableSummary } from "./DemoBar";
import { PalaceGateHero } from "./PalaceGateHero";

interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
}

interface MenuItem {
  id: string;
  category_id: string;
  name: string;
  description: string;
  price: number;
  image_url: string;
  dietary_type: "veg" | "non_veg" | "vegan";
  allergens: string[];
  is_bestseller: boolean;
  is_available: boolean;
}

interface RestaurantInfo {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  tagline: string;
  description: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  opening_hours: string;
  currency_symbol: string;
}

const GALLERY_ITEMS = [
  {
    src: "/images/hero-dining.jpg",
    title: "The Main Dining Hall",
    category: "Ambience",
  },
  {
    src: "/images/signature-feast.jpg",
    title: "Royal Tandoori & Makhani Feast",
    category: "Cuisine",
  },
  {
    src: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1000&q=80",
    title: "Warm Evening Lounge",
    category: "Ambience",
  },
  {
    src: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=1000&q=80",
    title: "Hyderabadi Saffron Dum Biryani",
    category: "Cuisine",
  },
  {
    src: "https://images.unsplash.com/photo-1544148103-0773bf10d330?auto=format&fit=crop&w=1000&q=80",
    title: "Private Dining Celebrations",
    category: "Ambience",
  },
  {
    src: "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=1000&q=80",
    title: "Old Delhi Butter Chicken",
    category: "Cuisine",
  },
];

const REVIEWS = [
  {
    author: "Anil Mendon",
    badge: "Local Guide · 168 reviews",
    rating: 4,
    text: "We had a lunch & also a dinner with different set of items. Food was great and the North Indian & Tandoori platters are a must-try in Palghar.",
  },
  {
    author: "Bhavik Churi",
    badge: "Local Guide · 183 reviews",
    rating: 4,
    text: "Ambience and interior is best in Palghar. Great family dining atmosphere with warm lighting, comfortable seating, and rich Mughlai flavours.",
  },
  {
    author: "Sneha Sawant",
    badge: "Verified Diner",
    rating: 5,
    text: "The QR table ordering makes dining with a big family effortless — we added extra garlic naans and desserts right from our table without waiting.",
  },
];

const EASE_LUXURY = [0.22, 1, 0.36, 1] as const;

export function LuxuryHome({
  restaurant,
  categories,
  items,
  tables,
}: {
  restaurant: RestaurantInfo;
  categories: Category[];
  items: MenuItem[];
  tables: DemoTableSummary[];
}) {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 24 });

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [activeCat, setActiveCat] = useState<string>(categories[0]?.id || "all");
  const [menuDrawerOpen, setMenuDrawerOpen] = useState(false);
  const [drawerCat, setDrawerCat] = useState<string>(categories[0]?.id || "");
  const [lightboxImg, setLightboxImg] = useState<(typeof GALLERY_ITEMS)[0] | null>(null);
  const [galleryFilter, setGalleryFilter] = useState<"All" | "Ambience" | "Cuisine">("All");

  // Reservation form state
  const [resForm, setResForm] = useState({
    guestName: "",
    email: "",
    phone: "",
    reservationDate: "2026-12-27",
    reservationTime: "20:00",
    guestsCount: 4,
    specialRequests: "",
  });
  const [resSubmitting, setResSubmitting] = useState(false);
  const [resResult, setResResult] = useState<{
    ok: boolean;
    message: string;
    status?: string;
  } | null>(null);

  const visibleMenuItems =
    activeCat === "all"
      ? items.slice(0, 6)
      : items.filter((i) => i.category_id === activeCat).slice(0, 6);

  const drawerItems = items.filter((i) =>
    drawerCat ? i.category_id === drawerCat : true
  );

  const firstTableToken = tables[0]?.qr_token;

  async function handleReservationSubmit(e: React.FormEvent) {
    e.preventDefault();
    setResSubmitting(true);
    setResResult(null);
    try {
      const resp = await fetch("/api/public/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurantId: restaurant.id,
          ...resForm,
          guestsCount: Number(resForm.guestsCount),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setResResult({ ok: false, message: data.error || "Unable to submit enquiry." });
      } else {
        setResResult({
          ok: true,
          status: data.reservation?.status || "ENQUIRY",
          message:
            "Your table reservation enquiry has been received. Our concierge will confirm shortly.",
        });
        setResForm({
          guestName: "",
          email: "",
          phone: "",
          reservationDate: "2026-12-27",
          reservationTime: "20:00",
          guestsCount: 4,
          specialRequests: "",
        });
      }
    } catch {
      setResResult({ ok: false, message: "Network error. Please try again." });
    } finally {
      setResSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#171615] text-[#F5F0E8] overflow-x-clip">
      {/* Top Gold Scroll Progress Indicator */}
      <motion.div
        style={{ scaleX }}
        className="fixed top-0 left-0 right-0 z-50 h-[3px] origin-left bg-gradient-to-r from-[#C5A46D] via-[#F5F0E8] to-[#C5A46D]"
      />
      <DemoBar tables={tables} currentRoute="home" />

      {/* Top Editorial Navigation (Pure Luxury Header — centered on mobile) */}
      <header className="sticky top-0 z-40 border-b border-[#C5A46D]/15 bg-[#171615]/85 backdrop-blur-md">
        <div className="mx-auto grid max-w-7xl grid-cols-[40px_1fr_40px] items-center px-4 py-3.5 lg:flex lg:justify-between lg:px-6 lg:py-4">
          <div className="lg:hidden" />
          <nav className="hidden lg:flex items-center gap-7 text-[11px] uppercase tracking-[0.22em] text-[#D9CCBA]">
            <a href="#story" className="hover:text-[#C5A46D] transition">
              Our Story
            </a>
            <a href="#menu" className="hover:text-[#C5A46D] transition">
              Menu
            </a>
            <a href="#experience" className="hover:text-[#C5A46D] transition">
              Experience
            </a>
            <a href="#gallery" className="hover:text-[#C5A46D] transition">
              Gallery
            </a>
            <a href="#contact" className="hover:text-[#C5A46D] transition">
              Contact
            </a>
          </nav>

          <Link href="/" className="flex flex-col items-center text-center group">
            <Crown className="h-4 w-4 text-[#C5A46D] mb-1 transition group-hover:scale-110" />
            <span className="font-serif text-xl md:text-2xl tracking-[0.14em] text-[#F5F0E8] uppercase">
              The Royal Family
            </span>
            <span className="text-[9px] uppercase tracking-[0.3em] text-[#C5A46D]">
              Restaurant · Lounge &amp; Bar
            </span>
          </Link>

          <div className="hidden lg:flex items-center gap-5">
            <a
              href="tel:+919876543210"
              className="text-xs tracking-wider text-[#D9CCBA] hover:text-[#C5A46D] transition"
            >
              +91 98765 43210
            </a>
            {firstTableToken && (
              <Link
                href={`/menu/${restaurant.slug}/t/${firstTableToken}`}
                className="inline-flex items-center gap-1.5 border border-[#C5A46D]/40 px-3.5 py-2 text-[11px] uppercase tracking-[0.18em] text-[#C5A46D] hover:bg-[#C5A46D] hover:text-[#171615] transition"
              >
                <QrCode className="h-3.5 w-3.5" />
                Order QR
              </Link>
            )}
            <a
              href="#reservations"
              className="bg-[#C5A46D] px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#171615] hover:bg-[#D9CCBA] transition"
            >
              Book a Table
            </a>
          </div>

          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="lg:hidden p-2 text-[#F5F0E8]"
            aria-label="Open navigation menu"
          >
            <MenuIcon className="h-6 w-6" />
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileNavOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm lg:hidden"
          >
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.35, ease: EASE_LUXURY }}
              className="ml-auto flex h-full w-80 flex-col justify-between bg-[#211812] p-8 border-l border-[#C5A46D]/20"
            >
              <div>
                <div className="flex items-center justify-between pb-6 border-b border-[#C5A46D]/20">
                  <span className="font-serif text-xl text-[#C5A46D]">The Royal Family</span>
                  <button
                    type="button"
                    onClick={() => setMobileNavOpen(false)}
                    aria-label="Close navigation"
                  >
                    <X className="h-6 w-6 text-[#D9CCBA]" />
                  </button>
                </div>
                <div className="mt-8 flex flex-col gap-5 text-sm uppercase tracking-[0.2em]">
                  {["#story", "#menu", "#experience", "#gallery", "#reservations", "#contact"].map(
                    (href) => (
                      <a
                        key={href}
                        href={href}
                        onClick={() => setMobileNavOpen(false)}
                        className="text-[#F5F0E8] hover:text-[#C5A46D] transition"
                      >
                        {href.replace("#", "")}
                      </a>
                    )
                  )}
                </div>
              </div>
              <div className="space-y-3 border-t border-[#C5A46D]/20 pt-6">
                {firstTableToken && (
                  <Link
                    href={`/menu/${restaurant.slug}/t/${firstTableToken}`}
                    className="flex w-full items-center justify-center gap-2 border border-[#C5A46D] py-3 text-xs uppercase tracking-[0.2em] text-[#C5A46D]"
                  >
                    <QrCode className="h-4 w-4" />
                    Demo Table 01 QR
                  </Link>
                )}
                <a
                  href="#reservations"
                  onClick={() => setMobileNavOpen(false)}
                  className="block w-full bg-[#C5A46D] py-3 text-center text-xs font-semibold uppercase tracking-[0.2em] text-[#171615]"
                >
                  Reserve a Table
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CINEMATIC PALACE GATE-OPENING SCROLL HERO (Video 4 @TARKSHY_CS Style) */}
      <PalaceGateHero
        tagline={restaurant.tagline}
        onExploreMenu={() => setMenuDrawerOpen(true)}
      />

      {/* ANIMATED LUXURY MARQUEE RIBBON */}
      <div className="overflow-hidden border-y border-[#C5A46D]/25 bg-[#120E0B] py-4">
        <motion.div
          animate={{ x: ["0%", "-50%"] }}
          transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
          className="flex w-max items-center gap-10 whitespace-nowrap text-xs uppercase tracking-[0.35em] text-[#C5A46D]"
        >
          {[
            "THE ROYAL FAMILY RESTAURANT",
            "CHARCOAL TANDOOR & MUGHLAI",
            "ROYAL LOUNGE & BAR",
            "PRIVATE DINING ROOM",
            "PAANCHBATTI · PALGHAR WEST",
            "THE ROYAL FAMILY RESTAURANT",
            "CHARCOAL TANDOOR & MUGHLAI",
            "ROYAL LOUNGE & BAR",
            "PRIVATE DINING ROOM",
            "PAANCHBATTI · PALGHAR WEST",
          ].map((label, i) => (
            <span key={i} className="inline-flex items-center gap-10">
              <span>{label}</span>
              <span className="h-1.5 w-1.5 rotate-45 bg-[#C5A46D]" />
            </span>
          ))}
        </motion.div>
      </div>

      {/* SECTION 01: OUR STORY (Video 2 Editorial Numbered Reveal) */}
      <section id="story" className="border-t border-[#C5A46D]/15 bg-[#211812] py-16 md:py-28">
        <div className="mx-auto grid max-w-7xl gap-14 px-6 lg:grid-cols-12 lg:items-center">
          <motion.div
            initial={{ opacity: 0, y: 36 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.85, ease: EASE_LUXURY }}
            className="lg:col-span-5"
          >
            <p className="text-xs uppercase tracking-[0.28em] text-[#C5A46D]">
              01 / Our Heritage
            </p>
            <h2 className="mt-4 font-serif text-4xl leading-tight text-[#F5F0E8] md:text-5xl">
              Crafted with Royal Warmth &amp; Culinary Mastery
            </h2>
            <p className="mt-6 text-base leading-relaxed text-[#D9CCBA]">
              Nestled above Dominos at Paanchbatti, Palghar West,{" "}
              <strong className="text-[#F5F0E8] font-medium">
                The Royal Family Restaurant &amp; Lounge
              </strong>{" "}
              brings together slow-simmered Mughlai gravies, live charcoal tandoor,
              and contemporary family hospitality.
            </p>
            <p className="mt-4 text-sm leading-relaxed text-[#D9CCBA]/80">
              Led by Executive Chef Vikram Rathore, every spice blend is roasted in-house
              daily—balancing timeless Old Delhi recipes with modern presentation and
              seamless QR table dining.
            </p>

            <div className="mt-8 grid grid-cols-3 gap-6 border-t border-[#C5A46D]/20 pt-8">
              <div>
                <p className="font-serif text-3xl text-[#C5A46D]">25+</p>
                <p className="mt-1 text-[11px] uppercase tracking-wider text-[#D9CCBA]/70">
                  Dining Tables
                </p>
              </div>
              <div>
                <p className="font-serif text-3xl text-[#C5A46D]">527+</p>
                <p className="mt-1 text-[11px] uppercase tracking-wider text-[#D9CCBA]/70">
                  Google Reviews
                </p>
              </div>
              <div>
                <p className="font-serif text-3xl text-[#C5A46D]">₹200–1k</p>
                <p className="mt-1 text-[11px] uppercase tracking-wider text-[#D9CCBA]/70">
                  Per Guest
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ clipPath: "inset(10% 0% 10% 0%)", opacity: 0.4 }}
            whileInView={{ clipPath: "inset(0% 0% 0% 0%)", opacity: 1 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 1.0, ease: EASE_LUXURY }}
            className="relative lg:col-span-7"
          >
            <div className="aspect-[16/11] overflow-hidden border border-[#C5A46D]/25">
              <img
                src="/images/signature-feast.jpg"
                alt="Royal Tandoori Platter, Butter Chicken and Garlic Naan"
                className="h-full w-full object-cover transition duration-700 hover:scale-105"
              />
            </div>
            <div className="mt-4 flex items-center justify-between text-xs uppercase tracking-[0.2em] text-[#C5A46D]">
              <span>Royal Tandoor &amp; Dum Kitchen</span>
              <span>Veg &amp; Non-Veg Delicacies</span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* SECTION 02: SIGNATURE MENU SHOWCASE */}
      <section id="menu" className="border-t border-[#C5A46D]/15 bg-[#171615] py-16 md:py-28">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-[#C5A46D]">
                02 / Culinary Curation
              </p>
              <h2 className="mt-3 font-serif text-4xl text-[#F5F0E8] md:text-5xl">
                Signature Dishes
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setMenuDrawerOpen(true)}
              className="inline-flex items-center gap-2 border border-[#C5A46D] px-6 py-3 text-xs uppercase tracking-[0.2em] text-[#C5A46D] transition hover:bg-[#C5A46D] hover:text-[#171615] cursor-pointer"
            >
              <Utensils className="h-4 w-4" />
              <span>Open Full Menu Explorer</span>
            </button>
          </div>

          {/* Animated Category Tabs */}
          <div className="mt-10 flex gap-2 overflow-x-auto pb-3 border-b border-[#C5A46D]/15">
            {categories.map((cat) => {
              const active = activeCat === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCat(cat.id)}
                  className={`relative whitespace-nowrap px-4 py-2.5 text-xs uppercase tracking-[0.16em] transition cursor-pointer ${
                    active ? "text-[#171615] font-semibold" : "text-[#D9CCBA] hover:text-[#C5A46D]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="activeMenuCategory"
                      transition={{ type: "spring", stiffness: 360, damping: 30 }}
                      className="absolute inset-0 bg-[#C5A46D]"
                    />
                  )}
                  <span className="relative z-10">{cat.name}</span>
                </button>
              );
            })}
          </div>

          {/* Menu Grid */}
          <motion.div
            key={activeCat}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="mt-10 grid gap-8 md:grid-cols-2 lg:grid-cols-3"
          >
            {visibleMenuItems.map((dish, idx) => (
              <motion.div
                key={dish.id}
                initial={{ opacity: 0, y: 28, scale: 0.97 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.15 }}
                whileHover={{ y: -6 }}
                transition={{ duration: 0.55, delay: idx * 0.07, ease: EASE_LUXURY }}
                className="group border border-[#C5A46D]/15 bg-[#211812]/60 transition-colors hover:border-[#C5A46D]/60 hover:shadow-[0_14px_40px_rgba(197,164,109,0.08)]"
              >
                <div className="relative aspect-[16/10] overflow-hidden">
                  <img
                    src={dish.image_url}
                    alt={dish.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                  />
                  {dish.is_bestseller && (
                    <span className="absolute left-3 top-3 bg-[#C5A46D] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#171615]">
                      Bestseller
                    </span>
                  )}
                  <span
                    className={`absolute right-3 top-3 border px-2 py-0.5 text-[10px] uppercase tracking-wider backdrop-blur-sm ${
                      dish.dietary_type === "non_veg"
                        ? "border-red-400/60 bg-red-950/70 text-red-200"
                        : "border-emerald-400/60 bg-emerald-950/70 text-emerald-200"
                    }`}
                  >
                    {dish.dietary_type === "non_veg" ? "Non-Veg" : dish.dietary_type === "vegan" ? "Vegan" : "Veg"}
                  </span>
                </div>
                <div className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="font-serif text-2xl text-[#F5F0E8]">{dish.name}</h3>
                    <span className="font-serif text-xl text-[#C5A46D] whitespace-nowrap">
                      {restaurant.currency_symbol}
                      {dish.price}
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#D9CCBA]/80 line-clamp-2">
                    {dish.description}
                  </p>
                  {dish.allergens.length > 0 && (
                    <p className="mt-3 text-[11px] uppercase tracking-wider text-[#74765E]">
                      Contains: {dish.allergens.join(", ")}
                    </p>
                  )}
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* SECTION 03: THE EXPERIENCE */}
      <section id="experience" className="border-t border-[#C5A46D]/15 bg-[#211812] py-24 md:py-32">
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl">
            <p className="text-xs uppercase tracking-[0.28em] text-[#C5A46D]">
              03 / Dining &amp; Lounge
            </p>
            <h2 className="mt-3 font-serif text-4xl text-[#F5F0E8] md:text-5xl">
              Four Distinct Atmospheres Under One Roof
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                num: "01",
                title: "Main Dining Hall",
                desc: "Carved wooden lattice partitions, warm chandeliers, and plush family seating for unforgettable lunches & dinners.",
              },
              {
                num: "02",
                title: "Royal Family Lounge & Bar",
                desc: "Happy-hour craft beverages, signature mocktails, and intimate booth seating designed for relaxed evenings.",
              },
              {
                num: "03",
                title: "Private Dining Room",
                desc: "Dedicated celebration spaces for birthdays, anniversaries, and family banquets with bespoke service.",
              },
            ].map((exp, idx) => (
              <motion.div
                key={exp.num}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.7, delay: idx * 0.12, ease: EASE_LUXURY }}
                className="border border-[#C5A46D]/20 bg-[#171615] p-8 transition hover:border-[#C5A46D]/60"
              >
                <span className="font-serif text-3xl text-[#C5A46D]">{exp.num}</span>
                <h3 className="mt-4 font-serif text-2xl text-[#F5F0E8]">{exp.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-[#D9CCBA]/80">{exp.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 04: GALLERY & GUEST REVIEWS */}
      <section id="gallery" className="border-t border-[#C5A46D]/15 bg-[#171615] py-24 md:py-32">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-[#C5A46D]">
                04 / Moments &amp; Reviews
              </p>
              <h2 className="mt-3 font-serif text-4xl text-[#F5F0E8] md:text-5xl">
                Inside The Royal Family
              </h2>
            </div>

            <div className="flex gap-2">
              {(["All", "Ambience", "Cuisine"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setGalleryFilter(f)}
                  className={`px-4 py-2 text-xs uppercase tracking-widest border transition cursor-pointer ${
                    galleryFilter === f
                      ? "border-[#C5A46D] bg-[#C5A46D] text-[#171615] font-semibold"
                      : "border-[#C5A46D]/25 text-[#D9CCBA] hover:border-[#C5A46D]"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {GALLERY_ITEMS.filter(
              (g) => galleryFilter === "All" || g.category === galleryFilter
            ).map((g, idx) => (
              <motion.button
                key={g.title}
                type="button"
                initial={{ opacity: 0, y: 24, scale: 0.96 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.2 }}
                whileHover={{ y: -4 }}
                transition={{ duration: 0.55, delay: idx * 0.08, ease: EASE_LUXURY }}
                onClick={() => setLightboxImg(g)}
                className="group relative aspect-[4/3] overflow-hidden border border-[#C5A46D]/15 text-left cursor-pointer"
              >
                <img
                  src={g.src}
                  alt={g.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-80 group-hover:opacity-100 transition" />
                <div className="absolute bottom-4 left-4 right-4">
                  <span className="text-[10px] uppercase tracking-[0.22em] text-[#C5A46D]">
                    {g.category}
                  </span>
                  <p className="font-serif text-xl text-[#F5F0E8]">{g.title}</p>
                </div>
              </motion.button>
            ))}
          </div>

          {/* Guest Reviews */}
          <div className="mt-16 grid gap-6 md:grid-cols-3">
            {REVIEWS.map((rev, idx) => (
              <motion.div
                key={rev.author}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                whileHover={{ y: -4 }}
                transition={{ duration: 0.55, delay: idx * 0.1, ease: EASE_LUXURY }}
                className="border border-[#C5A46D]/20 bg-[#211812]/50 p-6 transition-colors hover:border-[#C5A46D]/50"
              >
                <div className="flex gap-1 text-[#C5A46D]">
                  {Array.from({ length: rev.rating }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-[#C5A46D]" />
                  ))}
                </div>
                <p className="mt-4 text-sm italic leading-relaxed text-[#D9CCBA]">
                  &ldquo;{rev.text}&rdquo;
                </p>
                <div className="mt-5 border-t border-[#C5A46D]/15 pt-4">
                  <p className="font-serif text-lg text-[#F5F0E8]">{rev.author}</p>
                  <p className="text-[11px] text-[#D9CCBA]/60">{rev.badge}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 05: RESERVATION ENQUIRY */}
      <section
        id="reservations"
        className="border-t border-[#C5A46D]/15 bg-[#211812] py-24 md:py-32"
      >
        <div className="mx-auto grid max-w-7xl gap-12 px-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-xs uppercase tracking-[0.28em] text-[#C5A46D]">
              05 / Reservations
            </p>
            <h2 className="mt-3 font-serif text-4xl text-[#F5F0E8] md:text-5xl">
              Reserve Your Table
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#D9CCBA]">
              Planning a family dinner, private celebration, or evening at the Royal
              Lounge? Submit your reservation enquiry and our host desk will confirm
              your table immediately.
            </p>

            <div className="mt-8 space-y-4 border-t border-[#C5A46D]/20 pt-8 text-sm text-[#D9CCBA]">
              <div className="flex items-start gap-3">
                <MapPin className="h-4 w-4 text-[#C5A46D] shrink-0 mt-1" />
                <span>{restaurant.address}</span>
              </div>
              <div className="flex items-center gap-3">
                <Clock className="h-4 w-4 text-[#C5A46D] shrink-0" />
                <span>{restaurant.opening_hours}</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4 text-[#C5A46D] shrink-0" />
                <a href="tel:+919876543210" className="hover:text-[#C5A46D]">
                  {restaurant.phone}
                </a>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleReservationSubmit}
            className="lg:col-span-7 border border-[#C5A46D]/25 bg-[#171615] p-8 space-y-5"
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] uppercase tracking-widest text-[#C5A46D] mb-2">
                  Guest Name *
                </label>
                <input
                  required
                  type="text"
                  value={resForm.guestName}
                  onChange={(e) => setResForm({ ...resForm, guestName: e.target.value })}
                  placeholder="e.g. Rohan Deshmukh"
                  className="w-full border border-[#C5A46D]/25 bg-[#211812] px-4 py-3 text-sm text-[#F5F0E8] focus:border-[#C5A46D] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-widest text-[#C5A46D] mb-2">
                  Phone Number *
                </label>
                <input
                  required
                  type="tel"
                  value={resForm.phone}
                  onChange={(e) => setResForm({ ...resForm, phone: e.target.value })}
                  placeholder="+91 98XXX XXXXX"
                  className="w-full border border-[#C5A46D]/25 bg-[#211812] px-4 py-3 text-sm text-[#F5F0E8] focus:border-[#C5A46D] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-3">
              <div>
                <label className="block text-[11px] uppercase tracking-widest text-[#C5A46D] mb-2">
                  Email *
                </label>
                <input
                  required
                  type="email"
                  value={resForm.email}
                  onChange={(e) => setResForm({ ...resForm, email: e.target.value })}
                  placeholder="guest@example.com"
                  className="w-full border border-[#C5A46D]/25 bg-[#211812] px-4 py-3 text-sm text-[#F5F0E8] focus:border-[#C5A46D] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-widest text-[#C5A46D] mb-2">
                  Date *
                </label>
                <input
                  required
                  type="date"
                  value={resForm.reservationDate}
                  onChange={(e) =>
                    setResForm({ ...resForm, reservationDate: e.target.value })
                  }
                  className="w-full border border-[#C5A46D]/25 bg-[#211812] px-4 py-3 text-sm text-[#F5F0E8] focus:border-[#C5A46D] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-widest text-[#C5A46D] mb-2">
                  Time &amp; Guests *
                </label>
                <div className="flex gap-2">
                  <input
                    required
                    type="time"
                    value={resForm.reservationTime}
                    onChange={(e) =>
                      setResForm({ ...resForm, reservationTime: e.target.value })
                    }
                    className="w-full border border-[#C5A46D]/25 bg-[#211812] px-3 py-3 text-sm text-[#F5F0E8] focus:border-[#C5A46D] focus:outline-none"
                  />
                  <input
                    required
                    type="number"
                    min={1}
                    max={30}
                    value={resForm.guestsCount}
                    onChange={(e) =>
                      setResForm({ ...resForm, guestsCount: Number(e.target.value) })
                    }
                    className="w-20 border border-[#C5A46D]/25 bg-[#211812] px-3 py-3 text-sm text-[#F5F0E8] focus:border-[#C5A46D] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-widest text-[#C5A46D] mb-2">
                Special Requests
              </label>
              <textarea
                rows={3}
                value={resForm.specialRequests}
                onChange={(e) =>
                  setResForm({ ...resForm, specialRequests: e.target.value })
                }
                placeholder="Private dining room, birthday cake, high chair, Jain preparation..."
                className="w-full border border-[#C5A46D]/25 bg-[#211812] px-4 py-3 text-sm text-[#F5F0E8] focus:border-[#C5A46D] focus:outline-none"
              />
            </div>

            {resResult && (
              <div
                className={`flex items-start gap-3 border p-4 text-sm ${
                  resResult.ok
                    ? "border-emerald-500/40 bg-emerald-950/40 text-emerald-200"
                    : "border-red-500/40 bg-red-950/40 text-red-200"
                }`}
              >
                <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
                <div>
                  {resResult.status && (
                    <span className="inline-block mb-1 text-[10px] font-semibold uppercase tracking-widest bg-[#C5A46D] text-[#171615] px-2 py-0.5">
                      Status: {resResult.status}
                    </span>
                  )}
                  <p>{resResult.message}</p>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={resSubmitting}
              className="w-full bg-[#C5A46D] py-4 text-xs font-semibold uppercase tracking-[0.22em] text-[#171615] transition hover:bg-[#D9CCBA] disabled:opacity-50 cursor-pointer"
            >
              {resSubmitting ? "Submitting Enquiry..." : "Submit Reservation Enquiry"}
            </button>
          </form>
        </div>
      </section>

      {/* CONTACT & FOOTER */}
      <footer id="contact" className="border-t border-[#C5A46D]/20 bg-[#120E0B] py-16">
        <div className="mx-auto grid max-w-7xl gap-10 px-6 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2">
              <Crown className="h-5 w-5 text-[#C5A46D]" />
              <span className="font-serif text-2xl text-[#F5F0E8]">
                The Royal Family
              </span>
            </div>
            <p className="mt-3 text-sm text-[#D9CCBA]/80">{restaurant.description}</p>
            <div className="mt-5 flex gap-3">
              <a
                href={`https://wa.me/${restaurant.whatsapp.replace(/\D/g, "")}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 border border-[#C5A46D]/30 px-4 py-2 text-xs uppercase tracking-wider text-[#C5A46D] hover:bg-[#C5A46D] hover:text-[#171615] transition"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
              <a
                href="https://maps.google.com/?q=The+Royal+Family+Restaurant+Palghar+West"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 border border-[#C5A46D]/30 px-4 py-2 text-xs uppercase tracking-wider text-[#D9CCBA] hover:border-[#C5A46D] transition"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Google Maps
              </a>
            </div>
          </div>

          <div className="text-sm text-[#D9CCBA]/80 space-y-2">
            <p className="text-xs uppercase tracking-[0.22em] text-[#C5A46D] mb-3">
              Visit &amp; Hours
            </p>
            <p>{restaurant.address}</p>
            <p>{restaurant.opening_hours}</p>
            <p>Phone: {restaurant.phone}</p>
            <p>Email: {restaurant.email}</p>
          </div>

          <div className="text-sm text-[#D9CCBA]/80 space-y-2.5">
            <p className="text-xs uppercase tracking-[0.22em] text-[#C5A46D] mb-3">
              OMBRIX Platform Access
            </p>
            <Link href="/admin" className="block hover:text-[#C5A46D]">
              → Admin &amp; Billing Dashboard
            </Link>
            <Link href="/kitchen" className="block hover:text-[#C5A46D]">
              → Kitchen Display System (KDS)
            </Link>
            <Link href="/waiter" className="block hover:text-[#C5A46D]">
              → Waiter &amp; Captain App
            </Link>
            {firstTableToken && (
              <Link
                href={`/menu/${restaurant.slug}/t/${firstTableToken}`}
                className="block text-[#C5A46D] hover:underline"
              >
                → Launch Table 01 QR Experience
              </Link>
            )}
          </div>
        </div>

        <div className="mx-auto mt-12 flex max-w-7xl flex-col items-center justify-between gap-4 border-t border-[#C5A46D]/15 px-6 pt-8 text-xs text-[#D9CCBA]/60 sm:flex-row">
          <p>© 2026 The Royal Family Restaurant, Palghar. All rights reserved.</p>
          <p className="flex items-center gap-1.5 text-[#C5A46D]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Crafted by OMBRIX Development Team — &ldquo;Beyond Websites. Building Experiences.&rdquo;</span>
          </p>
        </div>
      </footer>

      {/* VIDEO 1 SIGNATURE SLIDE-OVER MENU EXPLORER */}
      <AnimatePresence>
        {menuDrawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
            onClick={() => setMenuDrawerOpen(false)}
          >
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.45, ease: EASE_LUXURY }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-2xl flex-col bg-[#F5F0E8] text-[#171615] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#211812]/15 px-8 py-6">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.25em] text-[#74765E]">
                    The Royal Family · Culinary Menu
                  </p>
                  <h3 className="font-serif text-3xl text-[#211812]">
                    Explore Our Kitchen
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setMenuDrawerOpen(false)}
                  className="p-2 text-[#211812] hover:bg-[#211812]/10 cursor-pointer"
                  aria-label="Close menu explorer"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <div className="flex gap-2 overflow-x-auto border-b border-[#211812]/10 px-8 py-3">
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setDrawerCat(c.id)}
                    className={`whitespace-nowrap px-3.5 py-1.5 text-xs uppercase tracking-wider transition cursor-pointer ${
                      drawerCat === c.id
                        ? "bg-[#211812] text-[#F5F0E8] font-semibold"
                        : "text-[#211812]/70 hover:text-[#211812]"
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>

              <div className="flex-1 overflow-y-auto px-8 py-6 space-y-5">
                {drawerItems.map((it) => (
                  <div
                    key={it.id}
                    className="flex gap-4 border-b border-[#211812]/10 pb-5"
                  >
                    <img
                      src={it.image_url}
                      alt={it.name}
                      className="h-20 w-24 shrink-0 object-cover"
                    />
                    <div className="flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <h4 className="font-serif text-xl text-[#211812]">
                          {it.name}
                        </h4>
                        <span className="font-serif text-lg font-semibold text-[#211812]">
                          {restaurant.currency_symbol}
                          {it.price}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#211812]/75">
                        {it.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {firstTableToken && (
                <div className="border-t border-[#211812]/15 bg-[#D9CCBA]/40 px-8 py-5 flex items-center justify-between gap-4">
                  <p className="text-xs text-[#211812]/80">
                    Dining in? Order directly from your table with instant kitchen sync.
                  </p>
                  <Link
                    href={`/menu/${restaurant.slug}/t/${firstTableToken}`}
                    className="shrink-0 bg-[#211812] px-5 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#F5F0E8] hover:bg-[#C5A46D] hover:text-[#171615] transition"
                  >
                    Order via Table QR
                  </Link>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Gallery Lightbox */}
      <AnimatePresence>
        {lightboxImg && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxImg(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-6"
          >
            <div className="relative max-w-4xl w-full" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setLightboxImg(null)}
                className="absolute -top-10 right-0 text-white hover:text-[#C5A46D] cursor-pointer"
              >
                <X className="h-7 w-7" />
              </button>
              <img
                src={lightboxImg.src}
                alt={lightboxImg.title}
                className="w-full max-h-[80vh] object-contain border border-[#C5A46D]/30"
              />
              <p className="mt-3 text-center font-serif text-2xl text-[#F5F0E8]">
                {lightboxImg.title}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
