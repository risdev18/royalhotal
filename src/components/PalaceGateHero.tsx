"use client";

import React, { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { Crown, ArrowRight, ChevronDown, Star } from "lucide-react";

export function PalaceGateHero({
  tagline,
  onExploreMenu,
}: {
  tagline: string;
  onExploreMenu: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  // Exterior facade zooms in toward the archway & fades as we enter
  const exteriorScale = useTransform(scrollYProgress, [0, 0.5], [1, 2.4]);
  const exteriorOpacity = useTransform(scrollYProgress, [0.25, 0.55], [1, 0]);
  const exteriorTitleOpacity = useTransform(scrollYProgress, [0, 0.22], [1, 0]);

  // Carved double gates swing/slide open
  const leftGateX = useTransform(scrollYProgress, [0.1, 0.65], ["0%", "-105%"]);
  const rightGateX = useTransform(scrollYProgress, [0.1, 0.65], ["0%", "105%"]);
  const gateOpacity = useTransform(scrollYProgress, [0.55, 0.72], [1, 0]);

  // Interior dining room zooms gently into focus & headline reveals
  const interiorScale = useTransform(scrollYProgress, [0.15, 1], [1.16, 1.0]);
  const interiorContentOpacity = useTransform(scrollYProgress, [0.52, 0.78], [0, 1]);
  const interiorContentY = useTransform(scrollYProgress, [0.52, 0.78], [40, 0]);

  return (
    <section ref={containerRef} className="relative h-[230vh] bg-[#120E0B]">
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        {/* LAYER 1: INTERIOR DINING ROOM (Revealed when gates open) */}
        <motion.div
          style={{ scale: interiorScale }}
          className="absolute inset-0 z-10"
        >
          <img
            src="/images/hero-dining.jpg"
            alt="Inside The Royal Family Restaurant"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#171615] via-[#171615]/55 to-[#171615]/30" />
        </motion.div>

        {/* Interior Hero Content (Fades in after entering gates) */}
        <motion.div
          style={{ opacity: interiorContentOpacity, y: interiorContentY }}
          className="relative z-20 mx-auto flex h-full max-w-7xl flex-col justify-end px-5 pb-24 sm:px-6 sm:pb-20"
        >
          <div className="inline-flex w-fit items-center gap-2 border border-[#C5A46D]/45 bg-[#171615]/75 px-4 py-1.5 backdrop-blur-sm">
            <Star className="h-3.5 w-3.5 fill-[#C5A46D] text-[#C5A46D]" />
            <span className="text-[11px] uppercase tracking-[0.22em] text-[#D9CCBA]">
              4.0 ★ (527+ Reviews) · Palghar West
            </span>
          </div>

          <h1 className="mt-5 max-w-4xl font-serif text-5xl leading-[1.05] text-[#F5F0E8] sm:text-6xl md:text-7xl lg:text-8xl">
            Where Every Bite Becomes a{" "}
            <span className="italic text-[#C5A46D]">Royal Memory.</span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#D9CCBA] md:text-lg">
            {tagline} Exceptional North Indian flavours, charcoal-fired tandoor &amp;
            curated lounge hospitality.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onExploreMenu}
              className="group inline-flex items-center gap-3 bg-[#C5A46D] px-7 py-4 text-xs font-semibold uppercase tracking-[0.22em] text-[#171615] transition hover:bg-[#F5F0E8] cursor-pointer"
            >
              <span>Explore Menu</span>
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </button>

            <a
              href="#reservations"
              className="inline-flex items-center gap-3 border border-[#F5F0E8]/40 bg-[#171615]/50 px-7 py-4 text-xs uppercase tracking-[0.22em] text-[#F5F0E8] backdrop-blur-sm transition hover:border-[#C5A46D] hover:text-[#C5A46D]"
            >
              Reserve a Table
            </a>
          </div>
        </motion.div>

        {/* LAYER 2: CARVED ROYAL DOUBLE GATES (Split open on scroll) */}
        <motion.div
          style={{ opacity: gateOpacity }}
          className="pointer-events-none absolute inset-0 z-30 flex"
        >
          {/* Left Gate */}
          <motion.div
            style={{ x: leftGateX }}
            className="relative h-full w-1/2 border-r-2 border-[#C5A46D]/70 bg-gradient-to-r from-[#17100b] via-[#281a11] to-[#1f140d] shadow-2xl flex items-center justify-end pr-6 md:pr-12"
          >
            <div className="absolute inset-4 border border-[#C5A46D]/25" />
            <div className="h-24 w-24 rounded-full border-2 border-[#C5A46D]/70 bg-[#17100b]/80 flex items-center justify-center shadow-[0_0_30px_rgba(197,164,109,0.25)]">
              <div className="h-10 w-10 rounded-full border border-[#C5A46D]" />
            </div>
          </motion.div>

          {/* Right Gate */}
          <motion.div
            style={{ x: rightGateX }}
            className="relative h-full w-1/2 border-l-2 border-[#C5A46D]/70 bg-gradient-to-l from-[#17100b] via-[#281a11] to-[#1f140d] shadow-2xl flex items-center justify-start pl-6 md:pl-12"
          >
            <div className="absolute inset-4 border border-[#C5A46D]/25" />
            <div className="h-24 w-24 rounded-full border-2 border-[#C5A46D]/70 bg-[#17100b]/80 flex items-center justify-center shadow-[0_0_30px_rgba(197,164,109,0.25)]">
              <div className="h-10 w-10 rounded-full border border-[#C5A46D]" />
            </div>
          </motion.div>
        </motion.div>

        {/* LAYER 3: GRAND PALACE / HOTEL EXTERIOR (Initial View at Scroll = 0) */}
        <motion.div
          style={{ scale: exteriorScale, opacity: exteriorOpacity }}
          className="pointer-events-none absolute inset-0 z-40"
        >
          <img
            src="/images/royal-exterior.jpg"
            alt="The Royal Family Restaurant Grand Exterior"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#120E0B] via-[#120E0B]/35 to-[#120E0B]/50" />

          <motion.div
            style={{ opacity: exteriorTitleOpacity }}
            className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
          >
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-[#C5A46D]/70 bg-[#171615]/80 backdrop-blur-md">
              <Crown className="h-8 w-8 text-[#C5A46D]" />
            </div>
            <p className="text-xs uppercase tracking-[0.38em] text-[#C5A46D]">
              Welcome to Palghar&apos;s Finest
            </p>
            <h2 className="mt-3 font-serif text-5xl tracking-[0.08em] text-[#F5F0E8] uppercase sm:text-6xl md:text-7xl drop-shadow-2xl">
              The Royal Family
            </h2>
            <p className="mt-2 text-xs uppercase tracking-[0.3em] text-[#D9CCBA]">
              Restaurant · Lounge &amp; Bar
            </p>

            <div className="mt-12 flex flex-col items-center gap-2 text-[11px] uppercase tracking-[0.28em] text-[#F5F0E8]">
              <span>Scroll to Open the Gates</span>
              <ChevronDown className="h-5 w-5 animate-bounce text-[#C5A46D]" />
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
