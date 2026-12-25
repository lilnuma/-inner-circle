import Link from "next/link";
import {redirect} from "next/navigation";
import {createSupabaseServerClient} from "@/lib/supabase/server";

export default async function AdminLayout({children}:{children:React.ReactNode}){
 const s=await createSupabaseServerClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login");
 const {data:m}=await s.from("memberships").select("role,status").eq("user_id",user.id).maybeSingle();
 if(!m||m.status!=="active"||m.role!=="leader")redirect("/headquarters/home");
 return <main className="mx-auto max-w-6xl px-5 py-10 md:px-8"><p className="eyebrow">Leadership only · Restricted</p><div className="mt-4 flex flex-wrap items-end justify-between gap-4"><h1 className="font-blackletter text-5xl text-[#e0d2bd]">The Office.</h1><nav className="flex flex-wrap gap-4 font-cinzel text-[9px] tracking-[.14em] text-[#c5a77a]"><Link href="/headquarters/admin">OVERVIEW</Link><Link href="/headquarters/admin/applications">PROPOSALS</Link><Link href="/headquarters/admin/invitations">INVITATIONS</Link><Link href="/headquarters/admin/members">MEMBERS</Link><Link href="/headquarters/admin/moderation">MODERATION</Link><Link href="/headquarters/admin/audit">AUDIT</Link></nav></div><div className="mt-8">{children}</div></main>;
}