import Link from "next/link";
import { redirect } from "next/navigation";
import { LockKeyhole } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function HeadquartersHome() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: membership } = await supabase
    .from("memberships")
    .select("role,status")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!membership || membership.status !== "active") {
    return <main className="site-shell flex min-h-svh items-center justify-center px-6">
      <section className="relative z-10 max-w-lg border border-[#765238]/35 bg-[#0b0809]/90 p-9 text-center">
        <LockKeyhole className="mx-auto text-[#a48650]" size={30}/>
        <p className="eyebrow mt-6">Headquarters</p>
        <h1 className="font-blackletter mt-3 text-5xl text-[#e0d2bd]">Access is sealed.</h1>
        <p className="mt-4 text-lg text-[#a99c8e]">This account does not have an active membership.</p>
        <form action="/auth/signout" method="post"><button className="secondary-cta font-cinzel mt-7 min-h-11 px-6 text-[10px] tracking-[.18em]">SIGN OUT</button></form>
      </section>
    </main>;
  }

  return <main className="site-shell min-h-svh px-6 py-10">
    <section className="relative z-10 mx-auto max-w-5xl">
      <p className="eyebrow">The Inner Circle · Headquarters</p>
      <h1 className="font-blackletter mt-5 text-6xl text-[#e0d2bd]">Welcome inside.</h1>
      <p className="mt-4 text-xl text-[#a99c8e]">Your membership is active. The headquarters experience is being assembled.</p>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {["Members","The Common Room","Archives","Announcements","Your Dossier",...(membership.role === "leader" ? ["Administration"] : [])].map((name) =>
          <div key={name} className="border border-[#765238]/30 bg-[#0b0809]/75 p-6">
            <p className="font-decorative text-xl text-[#d5c8b4]">{name}</p>
            <p className="mt-2 text-sm text-[#88796c]">Opening soon</p>
          </div>
        )}
      </div>
      <p className="mt-10 font-cinzel text-[9px] tracking-[.2em] text-[#927044]">{membership.role.toUpperCase()} ACCESS</p>
    </section>
  </main>;
}