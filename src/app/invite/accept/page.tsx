import Link from "next/link";

export default function InviteAcceptPage() {
  return <main className="site-shell flex min-h-svh items-center justify-center px-6">
    <section className="relative z-10 max-w-lg border border-[#765238]/35 bg-[#0b0809]/90 p-9 text-center">
      <p className="eyebrow">Invitation</p>
      <h1 className="font-blackletter mt-4 text-5xl text-[#e0d2bd]">Your place awaits.</h1>
      <p className="mt-4 text-lg text-[#a99c8e]">Invitation acceptance is not enabled yet. Please use the secure link from your invitation after the account setup flow is activated.</p>
      <Link href="/" className="secondary-cta font-cinzel mt-7 inline-flex min-h-11 items-center px-6 text-[10px] tracking-[.18em]">RETURN</Link>
    </section>
  </main>;
}