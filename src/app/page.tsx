import Link from "next/link";
import { ArrowUpRight, LockKeyhole, Shield } from "lucide-react";

export default function HomePage() {
  return (
    <main className="site-shell home-shell flex min-h-svh flex-col">
      <div className="hero-architecture" aria-hidden="true" />
      <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-7 md:px-12">
        <Link href="/" aria-label="The Inner Circle home" className="font-decorative text-[11px] tracking-[.24em] text-[#c4a77b]">
          I · C
        </Link>
        <div className="eyebrow hidden sm:block">Private membership · Est. 2026</div>
        <Link href="/login" className="font-cinzel flex items-center gap-2 text-[10px] tracking-[.2em] text-[#b8a995] transition hover:text-[#e0d2bd]">
          <LockKeyhole size={13} strokeWidth={1.4} /> MEMBER LOGIN
        </Link>
      </header>

      <section className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-6 pb-24 pt-12 text-center md:pt-16">
        <div className="eyebrow mb-9">A private society</div>
        <div className="seal mb-10" aria-label="The Inner Circle seal">
          <div className="text-center">
            <div className="font-decorative text-[27px] leading-none text-[#c5a77a]">I C</div>
            <div className="mt-2 font-cinzel text-[7px] tracking-[.28em] text-[#9c7b53]">MMXXVI</div>
          </div>
        </div>
        <h1 className="hero-title font-blackletter text-[clamp(3.1rem,10vw,7.4rem)] leading-[.94]">
          THE INNER<br className="sm:hidden" /> CIRCLE
        </h1>
        <div className="mt-8 flex w-full max-w-md items-center gap-4">
          <div className="gold-rule flex-1" />
          <span className="font-cinzel text-[9px] tracking-[.32em] text-[#9a7952]">VIII · I</span>
          <div className="gold-rule flex-1" />
        </div>
        <p className="font-cinzel mt-7 text-[10px] tracking-[.25em] text-[#a98e76] sm:text-[11px]">
          8 MEMBERS. ONE LEADER. QUESTIONABLE DECISIONS.
        </p>
        <p className="mt-5 max-w-md text-[19px] leading-relaxed text-[#a99c8e] md:text-[21px]">
          A private space for the people who belong.
        </p>
        <div className="mt-11 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
          <Link href="/apply" className="primary-cta font-cinzel inline-flex min-h-12 w-full items-center justify-center gap-3 px-7 text-[10px] tracking-[.2em] sm:w-auto">
            APPLY FOR MEMBERSHIP <ArrowUpRight size={14} />
          </Link>
          <Link href="/login" className="secondary-cta font-cinzel inline-flex min-h-12 w-full items-center justify-center gap-2 px-7 text-[10px] tracking-[.2em] sm:w-auto">
            <LockKeyhole size={13} /> MEMBER ACCESS
          </Link>
        </div>
        <div className="mt-16 flex items-center gap-2 text-[#76675d]">
          <Shield size={12} strokeWidth={1.2} />
          <span className="font-cinzel text-[8px] tracking-[.2em]">PRIVATE BY DESIGN · MEMBERSHIP IS BY INVITATION</span>
        </div>
      </section>

      <footer className="relative z-10 mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-3 border-t border-[#6f4b32]/20 px-6 py-6 sm:flex-row md:px-12">
        <span className="font-cinzel text-[8px] tracking-[.22em] text-[#76675d]">THE INNER CIRCLE</span>
        <span className="text-[13px] italic text-[#76675d]">Not everything is meant for everyone.</span>
        <span className="font-cinzel text-[8px] tracking-[.18em] text-[#76675d]">EST. MMXXVI</span>
      </footer>
    </main>
  );
}