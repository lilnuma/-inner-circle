import Link from "next/link";
import {createSupabaseServerClient} from "@/lib/supabase/server";
export default async function AdminHome(){
 const s=await createSupabaseServerClient();
 const [{count:pending},{count:active},{count:invites}]=await Promise.all([
  s.from("applications").select("*",{count:"exact",head:true}).eq("status","pending"),
  s.from("memberships").select("*",{count:"exact",head:true}).eq("status","active"),
  s.from("invitations").select("*",{count:"exact",head:true}).eq("status","pending")
 ]);
 const cards=[["Pending proposals",pending??0,"/headquarters/admin/applications"],["Active members",active??0,"/headquarters/admin/members"],["Pending invitations",invites??0,"/headquarters/admin/invitations"]];
 return <div><p className="text-lg text-[#a99c8e]">A quiet command centre for the affairs of the circle.</p><div className="mt-7 grid gap-4 md:grid-cols-3">{cards.map(([label,count,href])=><Link key={String(label)} href={String(href)} className="border border-[#765238]/30 bg-[#0b0809]/80 p-6"><p className="font-cinzel text-[9px] tracking-[.16em] text-[#a48650]">{label}</p><p className="mt-3 font-decorative text-4xl text-[#e0d2bd]">{count}</p><p className="mt-4 text-sm text-[#928477]">Manage →</p></Link>)}</div><p className="mt-8 max-w-2xl text-sm leading-relaxed text-[#76675d]">All leadership operations are checked against your active leader membership on the server. Rejections are silent and never create an account or send an email.</p></div>;
}