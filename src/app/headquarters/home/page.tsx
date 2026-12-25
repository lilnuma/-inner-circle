import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function HeadquartersHome() {
 const supabase=await createSupabaseServerClient();
 const {data:{user}}=await supabase.auth.getUser();
 const {data:profile}=await supabase.from("profiles").select("display_name").eq("id",user!.id).maybeSingle();
 const {data:membership}=await supabase.from("memberships").select("role").eq("user_id",user!.id).single();
 const tiles=[["Members","Meet the people in the circle.","/headquarters/members"],["The Common Room","The conversation never really ends.","/headquarters/chat"],["Archives","Files and shared records.","/headquarters/archives"],["Announcements","Messages from the leadership.","/headquarters/announcements"],["Your Dossier","Your place in the circle.","/headquarters/profile"]];
 return <main className="mx-auto max-w-6xl px-5 py-12 md:px-8"><p className="eyebrow">Private headquarters · {membership?.role}</p><h1 className="font-blackletter mt-4 text-5xl text-[#e0d2bd] md:text-7xl">Welcome inside, {profile?.display_name??"member"}.</h1><p className="mt-4 max-w-xl text-xl text-[#a99c8e]">The outside world can wait. You are among your own.</p><div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{tiles.map(([title,description,href])=><Link key={href} href={href} className="group border border-[#765238]/30 bg-[#0b0809]/75 p-7 transition hover:border-[#a5162b]/60"><p className="font-decorative text-2xl text-[#d5c8b4]">{title}</p><p className="mt-3 text-base text-[#928477]">{description}</p><p className="font-cinzel mt-8 text-[9px] tracking-[.2em] text-[#a48650] group-hover:text-[#d5c8b4]">ENTER →</p></Link>)}</div></main>;
}