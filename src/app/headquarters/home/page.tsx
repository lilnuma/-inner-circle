import Link from "next/link";
import { LockKeyhole } from "lucide-react";

export default function HeadquartersGate() {
  return <main className="site-shell flex min-h-svh items-center justify-center px-6">
    <section className="relative z-10 max-w-lg border border-[#765238]/35 bg-[#0b0809]/90 p-9 text-center">
      <LockKeyhole className="mx-auto text-[#a48650]" size={30}/>
      <p className="eyebrow mt-6">Headquarters</p>
      <h1 className="font-blackletter mt-3 text-5xl text-[#e0d2bd]">Access is sealed.</h1>
      <p className="mt-4 text-lg text-[#a99c8e]">The member area is being prepared. Full server-side session and active-membership enforcement must be completed before this area opens.</p>
      <Link href="/login" className="secondary-cta font-cinzel mt-7 inline-flex min-h-11 items-center px-6 text-[10px] tracking-[.18em]">RETURN TO LOGIN</Link>
    </section>
  </main>;
}